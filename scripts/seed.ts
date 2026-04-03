import 'dotenv/config'
import crypto from "node:crypto";
import { pool, runMigrations } from "../src/db/client";

const TEST_TOKEN = "test-token-local-dev";
const TOKEN_HASH = crypto
  .createHash("sha256")
  .update(TEST_TOKEN)
  .digest("hex");

async function seed(): Promise<void> {
  await runMigrations();

  const tenantResult = await pool.query<{
    id: string;
  }>(`
    INSERT INTO tenants (name, slug, billing_email, contract_healing_limit, overage_rate_cents)
    VALUES ('Test Company', 'test-company', 'dev@test.com', 10000, 10)
    ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
    RETURNING id
  `);

  const tenantId = tenantResult.rows[0].id;
  // eslint-disable-next-line no-console
  console.log("Tenant ID:", tenantId);

  const projectResult = await pool.query<{
    id: string;
  }>(`
    INSERT INTO projects (tenant_id, name)
    VALUES ($1, 'Test Project')
    ON CONFLICT DO NOTHING
    RETURNING id
  `, [tenantId]);

  let projectId: string;
  if (projectResult.rows.length > 0) {
    projectId = projectResult.rows[0].id;
  } else {
    const existing = await pool.query<{ id: string }>(
      "SELECT id FROM projects WHERE tenant_id = $1 LIMIT 1",
      [tenantId]
    );
    projectId = existing.rows[0].id;
  }

  // eslint-disable-next-line no-console
  console.log("Project ID:", projectId);

  await pool.query(`
    INSERT INTO service_tokens (tenant_id, project_id, token_hash, label)
    VALUES ($1, $2, $3, 'local-dev')
    ON CONFLICT (token_hash) DO NOTHING
  `, [tenantId, projectId, TOKEN_HASH]);

  // eslint-disable-next-line no-console
  console.log("");
  // eslint-disable-next-line no-console
  console.log("=== Add these to healer-agent .env ===");
  // eslint-disable-next-line no-console
  console.log(`HEALER_SERVICE_TOKEN=${TEST_TOKEN}`);
  // eslint-disable-next-line no-console
  console.log(`HEALER_TENANT_ID=${tenantId}`);
  // eslint-disable-next-line no-console
  console.log(`HEALER_PROJECT_ID=${projectId}`);
  // eslint-disable-next-line no-console
  console.log("HEALER_API_BASE=http://localhost:3000/v1");

  await pool.end();
}

seed().catch((err: unknown) => {
  // eslint-disable-next-line no-console
  console.error(err);
});

