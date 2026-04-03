import express from "express";
import { pool } from "../../db/client";
import { tenantAuth } from "../middleware/tenant-auth";
import { usageGuard } from "../middleware/usage-guard";

const router = express.Router();

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isOptionalNullableString(
  value: unknown
): value is string | null | undefined {
  return (
    value === undefined || value === null || typeof value === "string"
  );
}

function isOptionalBoolean(value: unknown): value is boolean | undefined {
  return value === undefined || typeof value === "boolean";
}

function isOptionalNumber(value: unknown): value is number | undefined {
  return value === undefined || typeof value === "number";
}

function isOptionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === "string";
}

function badRequest(res: express.Response, error: string): void {
  res.status(400).json({ error });
}

router.get("/", tenantAuth, async (req, res) => {
  try {
    const tenantId = req.tenant?.tenantId;
    if (tenantId === undefined) {
      res.status(500).json({ error: "Tenant not set" });
      return;
    }

    const limitRaw = req.query.limit;
    const offsetRaw = req.query.offset;

    const limitNum =
      typeof limitRaw === "string" ? Number(limitRaw) : 50;
    const offsetNum =
      typeof offsetRaw === "string" ? Number(offsetRaw) : 0;

    const limit = Number.isFinite(limitNum)
      ? Math.min(Math.max(limitNum, 1), 200)
      : 50;
    const offset = Number.isFinite(offsetNum) ? Math.max(offsetNum, 0) : 0;

    const totalResult = await pool.query<{ total: string }>(
      "SELECT count(*)::text as total FROM healing_events WHERE tenant_id = $1",
      [tenantId]
    );
    const totalRow = totalResult.rows[0];
    const total = totalRow ? Number(totalRow.total) : 0;

    const eventsResult = await pool.query<Record<string, unknown>>(
      "SELECT * FROM healing_events WHERE tenant_id = $1 ORDER BY timestamp DESC LIMIT $2 OFFSET $3",
      [tenantId, limit, offset]
    );

    res.status(200).json({ events: eventsResult.rows, total });
  } catch {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.post(
  "/",
  tenantAuth,
  usageGuard,
  async (req, res): Promise<void> => {
    try {
      const body: unknown = req.body;
      if (body === null || typeof body !== "object") {
        badRequest(res, "Invalid JSON body");
        return;
      }

      const record = body as Record<string, unknown>;

      const original = record["original"];
      const timestamp = record["timestamp"];

      if (!isNonEmptyString(original)) {
        badRequest(res, "Missing or invalid `original`");
        return;
      }
      if (!isNonEmptyString(timestamp)) {
        badRequest(res, "Missing or invalid `timestamp`");
        return;
      }

      const hasKey = (key: string): boolean => Object.prototype.hasOwnProperty.call(record, key);

      // healed: string | null
      if (hasKey("healed") && !isOptionalNullableString(record["healed"])) {
        badRequest(res, "Invalid optional `healed`");
        return;
      }
      const healed =
        record["healed"] === undefined
          ? null
          : (record["healed"] as string | null);

      // confidence: number
      if (
        hasKey("confidence") &&
        !isOptionalNumber(record["confidence"])
      ) {
        badRequest(res, "Invalid optional `confidence`");
        return;
      }
      const confidence =
        record["confidence"] === undefined
          ? null
          : (record["confidence"] as number);

      // strategy: string
      if (hasKey("strategy") && !isOptionalString(record["strategy"])) {
        badRequest(res, "Invalid optional `strategy`");
        return;
      }
      const strategy =
        record["strategy"] === undefined
          ? null
          : (record["strategy"] as string);

      // auto_applied: boolean
      if (hasKey("auto_applied") && !isOptionalBoolean(record["auto_applied"])) {
        badRequest(res, "Invalid optional `auto_applied`");
        return;
      }
      const autoApplied =
        record["auto_applied"] === undefined
          ? null
          : (record["auto_applied"] as boolean);

      // test_file: string
      if (hasKey("test_file") && !isOptionalString(record["test_file"])) {
        badRequest(res, "Invalid optional `test_file`");
        return;
      }
      const testFile =
        record["test_file"] === undefined
          ? null
          : (record["test_file"] as string);

      // ci_run_id: string
      if (hasKey("ci_run_id") && !isOptionalString(record["ci_run_id"])) {
        badRequest(res, "Invalid optional `ci_run_id`");
        return;
      }
      const ciRunId =
        record["ci_run_id"] === undefined
          ? null
          : (record["ci_run_id"] as string);

      const tenantId = req.tenant?.tenantId;
      const projectId = req.tenant?.projectId;
      if (tenantId === undefined || projectId === undefined) {
        res.status(500).json({ error: "Tenant not set" });
        return;
      }

      const yearMonth = new Date().toISOString().slice(0, 7);

      const client = await pool.connect();
      try {
        await client.query("BEGIN");

        await client.query(
          `INSERT INTO healing_events
            (tenant_id, project_id, timestamp, test_file, original, healed, confidence, strategy, auto_applied, ci_run_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [
            tenantId,
            projectId,
            timestamp,
            testFile,
            original,
            healed,
            confidence,
            strategy,
            autoApplied,
            ciRunId
          ]
        );

        await client.query(
          `INSERT INTO monthly_usage (tenant_id, year_month, healing_count)
             VALUES ($1, $2, 1)
           ON CONFLICT (tenant_id, year_month)
           DO UPDATE SET healing_count = monthly_usage.healing_count + 1`,
          [tenantId, yearMonth]
        );

        await client.query("COMMIT");
      } catch {
        await client.query("ROLLBACK");
        throw new Error("Database write failed");
      } finally {
        client.release();
      }

      res.status(201).json({ received: true });
    } catch {
      res.status(500).json({ error: "Internal Server Error" });
    }
  }
);

export default router;

