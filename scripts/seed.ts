import 'dotenv/config'
import crypto from "node:crypto";
import { pool, runMigrations } from "../src/db/client";

const TEST_TOKEN = "test-token-local-dev";
const TOKEN_HASH = crypto
  .createHash("sha256")
  .update(TEST_TOKEN)
  .digest("hex");

const RESET = process.argv.includes("--reset");

async function seed(): Promise<void> {
  await runMigrations();

  if (RESET) {
    // eslint-disable-next-line no-console
    console.log("⚠ Reset: all data cleared.");
    await pool.query("DELETE FROM healing_events;");
    await pool.query("DELETE FROM monthly_usage;");
    await pool.query("DELETE FROM service_tokens;");
    await pool.query("DELETE FROM projects;");
    await pool.query("DELETE FROM tenants;");
  }

  const tenantSlug = "test-company";
  const tenantName = "Test Company";
  const billingEmail = "dev@test.com";
  const contractHealingLimit = 10000;
  const overageRateCents = 10;

  const tenantExisting = await pool.query<{ id: string }>(
    "SELECT id FROM tenants WHERE slug = $1 LIMIT 1",
    [tenantSlug]
  );

  let tenantId: string;
  if (tenantExisting.rows.length > 0) {
    tenantId = tenantExisting.rows[0].id;
    // eslint-disable-next-line no-console
    console.log("✓ Tenant already exists, reusing.");
  } else {
    const tenantCreated = await pool.query<{ id: string }>(`
      INSERT INTO tenants (name, slug, billing_email, contract_healing_limit, overage_rate_cents)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
    `, [
      tenantName,
      tenantSlug,
      billingEmail,
      contractHealingLimit,
      overageRateCents
    ]);

    tenantId = tenantCreated.rows[0].id;
    // eslint-disable-next-line no-console
    console.log("✓ Tenant created.");
  }
  // eslint-disable-next-line no-console
  console.log("Tenant ID:", tenantId);

  const projectName = "Test Project";
  const projectExisting = await pool.query<{ id: string }>(
    "SELECT id FROM projects WHERE tenant_id = $1 AND name = $2 LIMIT 1",
    [tenantId, projectName]
  );

  if (projectExisting.rows.length > 0) {
    // eslint-disable-next-line no-console
    console.log("✓ Project already exists, reusing.");
  } else {
    // eslint-disable-next-line no-console
    console.log("✓ Project created.");
  }

  const projectUpsert = await pool.query<{ id: string }>(`
    INSERT INTO projects (tenant_id, name)
    VALUES ($1, $2)
    ON CONFLICT (tenant_id, name)
    DO UPDATE SET name = EXCLUDED.name
    RETURNING id
  `, [tenantId, projectName]);

  const projectId = projectUpsert.rows[0].id;
  // eslint-disable-next-line no-console
  console.log("Project ID:", projectId);

  const tokenExisting = await pool.query<{ id: string }>(
    "SELECT id FROM service_tokens WHERE token_hash = $1 LIMIT 1",
    [TOKEN_HASH]
  );

  if (tokenExisting.rows.length > 0) {
    // eslint-disable-next-line no-console
    console.log("✓ Service token already exists, reusing.");
  } else {
    // eslint-disable-next-line no-console
    console.log("✓ Service token created.");
  }

  await pool.query(
    `
      INSERT INTO service_tokens (tenant_id, project_id, token_hash, label)
      VALUES ($1, $2, $3, 'local-dev')
      ON CONFLICT (token_hash) DO NOTHING
    `,
    [tenantId, projectId, TOKEN_HASH]
  );

  // eslint-disable-next-line no-console
  console.log("");
  // eslint-disable-next-line no-console
  console.log("=== Copy these into ai-test-stabilizer/.env ===");
  // eslint-disable-next-line no-console
  console.log(`HEALER_SERVICE_TOKEN=${TEST_TOKEN}`);
  // eslint-disable-next-line no-console
  console.log(`HEALER_TENANT_ID=${tenantId}`);
  // eslint-disable-next-line no-console
  console.log(`HEALER_PROJECT_ID=${projectId}`);
  // eslint-disable-next-line no-console
  console.log("HEALER_API_BASE=http://localhost:3000/v1");
  // eslint-disable-next-line no-console
  console.log("===============================================");
  // eslint-disable-next-line no-console
  console.log(
    "Tip: Run `npm run dev` to start the API server, then paste these values into ai-test-stabilizer/.env"
  );

  await pool.end();
}

seed().catch((err: unknown) => {
  // eslint-disable-next-line no-console
  console.error(err);
});

