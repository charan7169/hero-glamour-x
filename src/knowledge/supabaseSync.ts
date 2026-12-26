export interface SupabaseConfig {
  url: string;
  serviceRoleKey: string;
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

function headers(cfg: SupabaseConfig, prefer?: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    apikey: cfg.serviceRoleKey,
    Authorization: `Bearer ${cfg.serviceRoleKey}`,
    ...(prefer ? { Prefer: prefer } : {}),
  };
}

export async function testSupabaseConnection(): Promise<{
  connected: boolean;
  status?: number;
  error?: string;
}> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    return { connected: false, error: "SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured." };
  }
  try {
    const res = await fetch(`${cfg.url}/rest/v1/knowledge_items?select=scoped_id&limit=1`, {
      method: "GET",
      headers: headers(cfg),
    });
    if (!res.ok) {
      return { connected: false, status: res.status, error: `HTTP ${res.status}` };
    }
    return { connected: true, status: res.status };
  } catch (err: any) {
    return { connected: false, error: err?.message || String(err) };
  }
}

export async function upsertSupabaseRow(
  table: "knowledge_items" | "oauth_tokens" | "oauth_clients" | "command_jobs" | "audit_logs" | "cognitive_memories" | "user_preferences",
  row: Record<string, unknown>,
  onConflict?: string
): Promise<boolean> {
  const cfg = getSupabaseConfig();
  if (!cfg) return false;
  try {
    const qs = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : "";
    const res = await fetch(`${cfg.url}/rest/v1/${table}${qs}`, {
      method: "POST",
      headers: headers(cfg, "resolution=merge-duplicates,return=minimal"),
      body: JSON.stringify(row),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchSupabaseRows<T = Record<string, unknown>>(
  table: "knowledge_items" | "oauth_tokens" | "oauth_clients" | "command_jobs" | "audit_logs" | "cognitive_memories" | "user_preferences",
  query = "select=*"
): Promise<T[]> {
  const cfg = getSupabaseConfig();
  if (!cfg) return [];
  try {
    const res = await fetch(`${cfg.url}/rest/v1/${table}?${query}`, {
      method: "GET",
      headers: headers(cfg),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? (data as T[]) : [];
  } catch {
    return [];
  }
}
