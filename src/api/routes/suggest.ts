import express from "express";
import Anthropic from "@anthropic-ai/sdk";
import { tenantAuth } from "../middleware/tenant-auth";

const router = express.Router();

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isTextBlock(
  block: unknown
): block is { type: "text"; text: string } {
  if (block === null || typeof block !== "object") {
    return false;
  }

  const record = block as Record<string, unknown>;
  return record["type"] === "text" && typeof record["text"] === "string";
}

router.post("/", tenantAuth, async (req, res) => {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (apiKey === undefined || apiKey.trim().length === 0) {
      res.status(503).json({ error: "LLM not configured" });
      return;
    }

    const body: unknown = req.body;
    if (body === null || typeof body !== "object") {
      res.status(400).json({ error: "Invalid JSON body" });
      return;
    }

    const record = body as Record<string, unknown>;

    const broken = record["broken"];
    const snapshot = record["snapshot"];
    const context = record["context"];

    if (!isNonEmptyString(broken)) {
      res.status(400).json({ error: "Missing or invalid `broken`" });
      return;
    }
    if (!isNonEmptyString(snapshot)) {
      res.status(400).json({ error: "Missing or invalid `snapshot`" });
      return;
    }
    if (!isNonEmptyString(context)) {
      res.status(400).json({ error: "Missing or invalid `context`" });
      return;
    }

    const snapshotFirst = snapshot.slice(0, 6000);

    const anthropic = new Anthropic({ apiKey });

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 100,
      system:
        "You are a Playwright test repair assistant. Reply with ONLY the corrected Playwright selector string — no explanation, no markdown, no quotes. Use getByRole > getByTestId > getByLabel > getByText > css priority.",
      messages: [
        {
          role: "user",
          content:
            `Broken selector: ${broken}\n` +
            `Test context: ${context}\n` +
            `Current DOM: ${snapshotFirst}`
        }
      ]
    });

    let extracted = "";
    for (const block of message.content) {
      if (isTextBlock(block)) {
        extracted += block.text;
      }
    }
    extracted = extracted.trim();

    if (extracted.length === 0 || extracted.length > 200) {
      res.status(422).json({ error: "No valid suggestion" });
      return;
    }

    res.status(200).json({ healed: extracted, confidence: 0.7 });
  } catch {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;

