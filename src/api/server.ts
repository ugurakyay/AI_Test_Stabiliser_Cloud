import "dotenv/config";
import express from "express";
import { runMigrations } from "../db/client";
import healingEventsRouter from "./routes/healing-events";
import suggestRouter from "./routes/suggest";
import cors from "cors";

const app = express();
app.use(express.json());
app.use(cors({ origin: "http://localhost:5173" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/v1/healing-events", healingEventsRouter);
app.use("/v1/suggest", suggestRouter);

async function start(): Promise<void> {
  await runMigrations();

  const portRaw = process.env.PORT;
  const port = portRaw !== undefined && portRaw.trim().length > 0 ? Number(portRaw) : 3000;

  app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`healer-cloud listening on port ${port}`);
  });
}

start().catch((err: unknown) => {
  // eslint-disable-next-line no-console
  console.error("Failed to start healer-cloud", err);
  process.exitCode = 1;
});

