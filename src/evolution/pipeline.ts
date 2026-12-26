import crypto from "node:crypto";
import {
  KnowledgeStore,
  KnowledgeCategory,
  EpistemicType,
  EvolutionProposal,
  KnowledgeItem,
  assessSourceCredibility,
  computeScopedId,
} from "../knowledge/store.js";
import { redactDeep } from "../security/guard.js";

export interface ProposeUpdateInput {
  itemId?: string;
  action: "add" | "update" | "deprecate";
  outcomeType: "success" | "rejected" | "failure" | "human_feedback" | "verified_outcome";
  category: KnowledgeCategory;
  epistemicType: EpistemicType;
  title: string;
  content: string;
  tags: string[];
  sourceUrl: string;
  provenance: string;
  license?: string;
  confidence?: number;
  projectId?: string | null;
  evidence?: Record<string, unknown>;
}

export function proposeKnowledgeUpdate(
  store: KnowledgeStore,
  input: ProposeUpdateInput
): {
  acceptedForReview: boolean;
  reason: string;
  proposal?: EvolutionProposal;
  duplicateCheck: ReturnType<KnowledgeStore["findDuplicateByHashOrSimilarity"]>;
  conflicts: string[];
} {
  const cleanInput = redactDeep(input).value;
  const cleanTitle = cleanInput.title;
  const cleanContent = cleanInput.content;
  const projectId = cleanInput.projectId ?? null;

  const duplicateCheck = store.findDuplicateByHashOrSimilarity(cleanTitle, cleanContent, projectId);
  if (cleanInput.action === "add" && duplicateCheck.exactDuplicateId) {
    store.logAudit("proposal_deduplicated", "pipeline", projectId, {
      duplicateOf: duplicateCheck.exactDuplicateId,
      title: cleanTitle,
    });
    return {
      acceptedForReview: false,
      reason: `Exact duplicate of existing item "${duplicateCheck.exactDuplicateId}".`,
      duplicateCheck,
      conflicts: [],
    };
  }

  const conflicts = store.detectConflicts(cleanTitle, cleanContent, cleanInput.category, projectId);
  const credibilityScore = assessSourceCredibility(cleanInput.sourceUrl, cleanInput.provenance);
  const confidence = Math.max(0.1, Math.min(1, cleanInput.confidence ?? credibilityScore));

  const itemId =
    cleanInput.itemId ??
    `${cleanInput.category.slice(0, 4)}-${crypto.createHash("sha1").update(cleanTitle).digest("hex").slice(0, 8)}`;

  const scopedId = computeScopedId(itemId, projectId);
  const existingRow = store
    .getRawDb()
    .prepare("SELECT version FROM knowledge_items WHERE scoped_id = ?")
    .get(scopedId) as { version: number } | undefined;

  const nextVersion = existingRow ? existingRow.version + 1 : 1;
  const contentHash = crypto
    .createHash("sha256")
    .update(`${cleanTitle} ${cleanContent}`.toLowerCase().replace(/\s+/g, " ").trim())
    .digest("hex");

  const proposedItem: Omit<KnowledgeItem, "createdAt" | "updatedAt"> = {
    id: itemId,
    version: nextVersion,
    category: cleanInput.category,
    epistemicType: cleanInput.epistemicType,
    title: cleanTitle,
    content: cleanContent,
    tags: cleanInput.tags,
    sourceUrl: cleanInput.sourceUrl,
    provenance: cleanInput.provenance,
    license: cleanInput.license ?? "Proprietary / Project Internal",
    credibilityScore,
    confidence,
    validationStatus: cleanInput.outcomeType === "rejected" ? "rejected" : "candidate",
    projectId,
    contentHash,
  };

  const proposalId = `prop-${crypto.randomUUID().slice(0, 12)}`;
  const now = new Date().toISOString();
  const evidenceObj = redactDeep(cleanInput.evidence ?? {}).value;

  store.withTransaction(() => {
    store
      .getRawDb()
      .prepare(`
        INSERT INTO evolution_proposals (
          id, item_id, project_id, action, outcome_type, proposed_json, evidence_json, conflict_ids_json,
          status, reviewer, created_at, reviewed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, NULL)
      `)
      .run(
        proposalId,
        itemId,
        projectId,
        cleanInput.action,
        cleanInput.outcomeType,
        JSON.stringify(proposedItem),
        JSON.stringify(evidenceObj),
        JSON.stringify(conflicts),
        "pending_review",
        now
      );

    store.logAudit("proposal_created", "pipeline", projectId, {
      proposalId,
      itemId,
      action: cleanInput.action,
      outcomeType: cleanInput.outcomeType,
      conflicts,
    });
  });

  return {
    acceptedForReview: true,
    reason: conflicts.length
      ? `Queued for human approval with ${conflicts.length} conflict(s) flagged.`
      : "Queued for human approval gate (pending_review).",
    proposal: {
      id: proposalId,
      itemId,
      action: cleanInput.action,
      outcomeType: cleanInput.outcomeType,
      proposedItem,
      evidence: evidenceObj,
      conflictIds: conflicts,
      status: "pending_review",
      reviewer: null,
      createdAt: now,
      reviewedAt: null,
    },
    duplicateCheck,
    conflicts,
  };
}

export function reviewKnowledgeProposal(
  store: KnowledgeStore,
  params: {
    proposalId: string;
    decision: "approve" | "reject";
    reviewer: string;
    notes?: string;
  }
): {
  proposalId: string;
  status: "approved" | "rejected";
  snapshotBeforeChange?: number;
  promotedItemId?: string;
} {
  const row = store
    .getRawDb()
    .prepare("SELECT * FROM evolution_proposals WHERE id = ?")
    .get(params.proposalId) as Record<string, unknown> | undefined;

  if (!row) {
    throw new Error(`Proposal "${params.proposalId}" not found.`);
  }
  if (row.status !== "pending_review") {
    throw new Error(`Proposal "${params.proposalId}" is already ${row.status}.`);
  }

  const proposedItem = JSON.parse(String(row.proposed_json)) as Omit<KnowledgeItem, "createdAt" | "updatedAt">;
  const action = String(row.action) as "add" | "update" | "deprecate";
  const now = new Date().toISOString();

  if (params.decision === "reject") {
    store
      .getRawDb()
      .prepare("UPDATE evolution_proposals SET status = 'rejected', reviewer = ?, reviewed_at = ? WHERE id = ?")
      .run(params.reviewer, now, params.proposalId);

    store.logAudit("proposal_rejected", params.reviewer, proposedItem.projectId, {
      proposalId: params.proposalId,
      itemId: proposedItem.id,
      notes: params.notes ?? "",
    });
    return { proposalId: params.proposalId, status: "rejected" };
  }

  // Human approval gate passed: take snapshot before mutating trusted KB
  const snapshotBeforeChange = store.createSnapshot(`Before approving ${params.proposalId} (${proposedItem.id})`);
  const scopedId = computeScopedId(proposedItem.id, proposedItem.projectId);
  const existing = store
    .getRawDb()
    .prepare("SELECT created_at FROM knowledge_items WHERE scoped_id = ?")
    .get(scopedId) as { created_at: string } | undefined;

  const finalStatus = action === "deprecate" ? "deprecated" : proposedItem.validationStatus === "rejected" ? "rejected" : "trusted";

  store.upsertKnowledgeItem({
    ...proposedItem,
    validationStatus: finalStatus,
    createdAt: existing?.created_at ?? now,
    updatedAt: now,
  });

  store
    .getRawDb()
    .prepare("UPDATE evolution_proposals SET status = 'approved', reviewer = ?, reviewed_at = ? WHERE id = ?")
    .run(params.reviewer, now, params.proposalId);

  store.logAudit("proposal_approved", params.reviewer, proposedItem.projectId, {
    proposalId: params.proposalId,
    itemId: proposedItem.id,
    finalStatus,
    snapshotBeforeChange,
    notes: params.notes ?? "",
  });

  return {
    proposalId: params.proposalId,
    status: "approved",
    snapshotBeforeChange,
    promotedItemId: proposedItem.id,
  };
}

export function listProposals(store: KnowledgeStore, status?: "pending_review" | "approved" | "rejected") {
  const rows = status
    ? (store.getRawDb().prepare("SELECT * FROM evolution_proposals WHERE status = ? ORDER BY created_at DESC").all(status) as Array<Record<string, unknown>>)
    : (store.getRawDb().prepare("SELECT * FROM evolution_proposals ORDER BY created_at DESC").all() as Array<Record<string, unknown>>);

  return rows.map((r) => ({
    id: String(r.id),
    itemId: String(r.item_id),
    action: String(r.action),
    outcomeType: String(r.outcome_type),
    proposedItem: JSON.parse(String(r.proposed_json)),
    evidence: JSON.parse(String(r.evidence_json)),
    conflictIds: JSON.parse(String(r.conflict_ids_json)),
    status: String(r.status),
    reviewer: r.reviewer ? String(r.reviewer) : null,
    createdAt: String(r.created_at),
    reviewedAt: r.reviewed_at ? String(r.reviewed_at) : null,
  }));
}

export interface BenchmarkCase {
  query: string;
  expectedIds: string[];
  category?: KnowledgeCategory;
}

const DEFAULT_BENCHMARK_CASES: BenchmarkCase[] = [
  { query: "WCAG text contrast ratio accessibility", expectedIds: ["univ-wcag-contrast"] },
  { query: "mobile touch target button size 44px", expectedIds: ["univ-touch-targets"] },
  { query: "ffmpeg xfade yuv444p broken phone video", expectedIds: ["inc-yuv444p-mobile"] },
  { query: "webgl context lost devicePixelRatio cleanup", expectedIds: ["univ-webgl-lifecycle"] },
  { query: "portrait 9:16 mobile video keyframes aspect ratio", expectedIds: ["inc-multi-ratio-keyframes"] },
  { query: "fixed header z-index pointer-events video overlay", expectedIds: ["univ-header-zindex-pointer"] },
];

export function runRetrievalBenchmark(store: KnowledgeStore, topK = 3) {
  let precisionSum = 0;
  let recallSum = 0;
  let rrSum = 0;
  const startAll = performance.now();

  const results = DEFAULT_BENCHMARK_CASES.map((tc) => {
    const t0 = performance.now();
    const hits = store.retrieveHybrid({ query: tc.query, topK, category: tc.category });
    const latencyMs = Number((performance.now() - t0).toFixed(3));
    const hitIds = hits.map((h) => h.item.id);
    const matched = tc.expectedIds.filter((id) => hitIds.includes(id));

    const precisionAtK = matched.length / topK;
    const recallAtK = matched.length / tc.expectedIds.length;
    const firstIdx = hitIds.findIndex((id) => tc.expectedIds.includes(id));
    const rr = firstIdx >= 0 ? 1 / (firstIdx + 1) : 0;

    precisionSum += precisionAtK;
    recallSum += recallAtK;
    rrSum += rr;

    return {
      query: tc.query,
      expectedIds: tc.expectedIds,
      topHitIds: hitIds,
      recallAtK,
      reciprocalRank: rr,
      latencyMs,
    };
  });

  const n = DEFAULT_BENCHMARK_CASES.length;
  return {
    casesEvaluated: n,
    topK,
    meanPrecisionAtK: Number((precisionSum / n).toFixed(3)),
    meanRecallAtK: Number((recallSum / n).toFixed(3)),
    meanReciprocalRank: Number((rrSum / n).toFixed(3)),
    totalMs: Number((performance.now() - startAll).toFixed(3)),
    results,
  };
}
