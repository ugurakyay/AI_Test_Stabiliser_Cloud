import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { pool } from "../../db/client";

declare global {
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface Request {
      tenant: { tenantId: string; projectId: string };
    }
  }
}

function unauthorized(res: Response): Response {
  return res.status(401).json({ error: "Unauthorized" });
}

export async function tenantAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authorization = req.header("Authorization");
    if (authorization === undefined) {
      unauthorized(res);
      return;
    }

    const bearerMatch = authorization.match(/^Bearer\s+(.+)$/i);
    if (bearerMatch === null) {
      unauthorized(res);
      return;
    }

    const token = bearerMatch[1]?.trim();
    if (token === undefined || token.length === 0) {
      unauthorized(res);
      return;
    }

    const tenantId = req.header("X-Tenant-ID")?.trim();
    const projectId = req.header("X-Project-ID")?.trim();
    if (tenantId === undefined || tenantId.length === 0) {
      unauthorized(res);
      return;
    }
    if (projectId === undefined || projectId.length === 0) {
      unauthorized(res);
      return;
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    interface TokenRow {
      tenant_id: string;
      project_id: string;
      expires_at: Date | null;
    }

    const result = await pool.query<TokenRow>(
      "SELECT tenant_id, project_id, expires_at FROM service_tokens WHERE token_hash = $1",
      [tokenHash]
    );

    const row = result.rows[0];
    if (row === undefined) {
      unauthorized(res);
      return;
    }

    if (row.expires_at !== null && row.expires_at.getTime() < Date.now()) {
      unauthorized(res);
      return;
    }

    if (row.tenant_id !== tenantId) {
      unauthorized(res);
      return;
    }

    if (row.project_id !== projectId) {
      unauthorized(res);
      return;
    }

    req.tenant = { tenantId: row.tenant_id, projectId: row.project_id };
    next();
  } catch {
    res.status(500).json({ error: "Internal Server Error" });
  }
}

