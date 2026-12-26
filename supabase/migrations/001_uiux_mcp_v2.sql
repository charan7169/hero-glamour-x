-- Universal UI/UX MCP — Supabase Postgres + pgvector Migration (Option 1 Free Cloud)
-- Enables persistent OAuth 2.1 tokens, knowledge items, workflow jobs, and 384-d semantic vectors
-- across Render redeploys.

create extension if not exists vector;

create table if not exists oauth_clients (
  client_id text primary key,
  client_secret_hash text,
  client_name text not null,
  redirect_uris_json jsonb not null,
  token_endpoint_auth_method text not null default 'none',
  created_at timestamptz not null default now()
);

create table if not exists oauth_codes (
  code_hash text primary key,
  client_id text not null,
  redirect_uri text not null,
  code_challenge text not null,
  resource text not null,
  scope text not null,
  subject text not null,
  allowed_project_id text,
  expires_at bigint not null,
  used integer not null default 0
);

create table if not exists oauth_tokens (
  token_hash text primary key,
  token_type text not null check (token_type in ('access', 'refresh')),
  client_id text not null,
  resource text not null,
  scope text not null,
  subject text not null,
  allowed_project_id text,
  paired_hash text,
  expires_at bigint not null,
  revoked integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists knowledge_items (
  scoped_id text primary key,
  id text not null,
  version integer not null default 1,
  project_id text,
  category text not null,
  epistemic_type text not null,
  title text not null,
  content text not null,
  tags_json jsonb not null default '[]'::jsonb,
  source_url text not null,
  provenance text not null,
  license text not null,
  credibility_score double precision not null default 0.7,
  confidence double precision not null default 0.7,
  validation_status text not null default 'candidate',
  content_hash text not null,
  embedding_model text,
  embedding_dim integer,
  embedding vector(384),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_knowledge_items_project on knowledge_items (project_id);
create index if not exists idx_knowledge_items_embedding on knowledge_items using ivfflat (embedding vector_cosine_ops) with (lists = 10);

create table if not exists command_jobs (
  job_id text primary key,
  project_id text,
  command text not null,
  status text not null,
  current_step integer not null default 1,
  steps_json jsonb not null,
  budget_json jsonb not null,
  logs_json jsonb not null default '[]'::jsonb,
  result_json jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id bigserial primary key,
  event_type text not null,
  actor text not null,
  project_id text,
  detail_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
