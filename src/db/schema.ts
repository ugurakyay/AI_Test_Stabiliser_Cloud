export const SCHEMA = `
CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  contract_healing_limit INTEGER NOT NULL DEFAULT 10000,
  overage_rate_cents INTEGER NOT NULL DEFAULT 10,
  billing_email TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS projects_tenant_name_unique
  ON projects (tenant_id, name);

CREATE TABLE IF NOT EXISTS service_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  project_id UUID REFERENCES projects(id),
  token_hash TEXT UNIQUE NOT NULL,
  label TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS healing_events (
  id BIGSERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  project_id UUID NOT NULL REFERENCES projects(id),
  timestamp TIMESTAMPTZ NOT NULL,
  test_file TEXT,
  original TEXT NOT NULL,
  healed TEXT,
  confidence REAL,
  strategy TEXT,
  auto_applied BOOLEAN,
  ci_run_id TEXT
);

CREATE INDEX IF NOT EXISTS idx_healing_events_tenant_time
  ON healing_events (tenant_id, timestamp);

CREATE TABLE IF NOT EXISTS monthly_usage (
  tenant_id UUID REFERENCES tenants(id),
  year_month TEXT NOT NULL,
  healing_count INTEGER DEFAULT 0,
  PRIMARY KEY (tenant_id, year_month)
);
`;

