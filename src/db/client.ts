import { Pool } from "pg";
import { SCHEMA } from "./schema";

const databaseUrl = process.env.DATABASE_URL;
if (databaseUrl === undefined || databaseUrl.trim().length === 0) {
  throw new Error("Missing required env var DATABASE_URL");
}

export const pool = new Pool({
  connectionString: databaseUrl
});

export async function runMigrations(): Promise<void> {
  // For now, we execute the entire schema in one go.
  // Later we can switch to a migration framework if needed.
  await pool.query(SCHEMA);
}

