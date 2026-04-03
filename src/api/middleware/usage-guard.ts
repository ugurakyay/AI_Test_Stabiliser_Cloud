import type { NextFunction, Request, Response } from "express";
import { pool } from "../../db/client";

export async function usageGuard(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.tenant?.tenantId;
    if (tenantId === undefined) {
      res.status(500).json({ error: "Tenant not set" });
      return;
    }

    const yearMonth = new Date().toISOString().slice(0, 7);

    interface UsageRow {
      healing_count: number | null;
    }

    const usageResult = await pool.query<UsageRow>(
      "SELECT healing_count FROM monthly_usage WHERE tenant_id = $1 AND year_month = $2",
      [tenantId, yearMonth]
    );
    const usageRow = usageResult.rows[0];
    const healingCount = usageRow?.healing_count ?? 0;

    interface ContractRow {
      contract_healing_limit: number;
      overage_rate_cents: number;
    }

    const contractResult = await pool.query<ContractRow>(
      "SELECT contract_healing_limit, overage_rate_cents FROM tenants WHERE id = $1",
      [tenantId]
    );
    const contractRow = contractResult.rows[0];
    if (contractRow === undefined) {
      res.status(500).json({ error: "Tenant contract not found" });
      return;
    }

    const { contract_healing_limit, overage_rate_cents } = contractRow;
    if (
      healingCount >= contract_healing_limit &&
      overage_rate_cents === 0
    ) {
      res.status(429).json({
        error: "Monthly limit reached. Upgrade your plan."
      });
      return;
    }

    next();
  } catch {
    res.status(500).json({ error: "Internal Server Error" });
  }
}

