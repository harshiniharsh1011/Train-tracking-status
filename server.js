import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import swaggerUi from "swagger-ui-express";
import {
  getTrainByNumber,
  getTrainsBetween,
  getLiveStatus,
  pruneCache,
} from "./services/erail.js";
import { searchStations } from "./services/stations.js";
import {
  recordSearch,
  listHistory,
  clearHistory,
} from "./services/history.js";
import {
  getStats,
  registerClient,
  noteActivity,
  startBackgroundWorker,
} from "./services/workers.js";
import { getSuburbanJourneyFare } from "./services/fare.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

/** Swagger / OpenAPI documentation */
const openapiSpec = JSON.parse(
  fs.readFileSync(path.join(__dirname, "docs", "openapi.json"), "utf8")
);
app.get("/openapi.json", (_req, res) => res.json(openapiSpec));
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(openapiSpec, { customSiteTitle: "RailPulse API Docs" })
);

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

/** Health & environment check */
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    message: "Chennai suburban train status API is running",
    stats: getStats(),
    time: new Date().toISOString(),
  });
});

/** Real-time Server-Sent Events stream (live users, worker ticks, live searches) */
app.get("/api/stream", (req, res) => {
  registerClient(req, res);
});

/** Snapshot of live users, background worker & hot trains */
app.get("/api/stats", (_req, res) => {
  res.json({ success: true, data: getStats() });
});

/** Station autocomplete search */
app.get("/api/stations", (req, res) => {
  const results = searchStations(req.query.q || "", Number(req.query.limit) || 12);
  res.json({ success: true, count: results.length, data: results });
});

/** Fare estimate for an adult one-way Chennai suburban journey */
app.get("/api/fare", (req, res) => {
  const fare = getSuburbanJourneyFare(req.query.from, req.query.to);
  res.json({ success: true, data: fare });
});

/** Live running status for a supported Chennai suburban train */
app.get(
  "/api/live/:number",
  asyncHandler(async (req, res) => {
    const num = String(req.params.number).trim();
    const fresh = req.query.fresh === "1" || req.query.fresh === "true";
    const silent = req.query.silent === "1";
    await getTrainByNumber(num);
    const data = await getLiveStatus(num, req.query.from, { fresh });
    if (!silent) {
      noteActivity({ kind: "live", query: num, title: data.trainName || num });
      recordSearch({
        kind: "live",
        query: num,
        title: `${num} ${data.trainName || ""}`.trim(),
        meta: { delayStatus: data.delayStatus, from: data.from?.code, to: data.to?.code },
      }).catch(() => {});
    }
    res.json({ success: true, data });
  })
);

/** Chennai suburban train info & schedule summary */
app.get(
  "/api/train/:number",
  asyncHandler(async (req, res) => {
    const data = await getTrainByNumber(req.params.number);
    res.json({ success: true, data });
  })
);

/** Suburban trains on supported Chennai station corridors */
app.get(
  "/api/between",
  asyncHandler(async (req, res) => {
    const { from, to } = req.query;
    if (!from || !to) {
      return res.status(400).json({
        success: false,
        error: "Query params required: from and to (supported Chennai suburban station codes like MSB, CGL, MAS, AJJ, TRT, VLCY)",
      });
    }
    const data = await getTrainsBetween(String(from), String(to));
    const label = `${data.from} → ${data.to}`;
    noteActivity({ kind: "between", query: label, title: `${label} (${data.count} trains)` });
    recordSearch({
      kind: "between",
      query: label,
      title: `${label} (${data.count} trains)`,
      meta: { from: data.from, to: data.to, count: data.count },
    }).catch(() => {});
    res.json({ success: true, data });
  })
);

/** Past search history (Supabase when configured, otherwise in-memory) */
app.get(
  "/api/history",
  asyncHandler(async (req, res) => {
    const data = await listHistory(Number(req.query.limit) || 25);
    res.json({ success: true, ...data });
  })
);

app.delete(
  "/api/history",
  asyncHandler(async (_req, res) => {
    const data = await clearHistory();
    res.json({ success: true, ...data });
  })
);

app.use((err, _req, res, _next) => {
  console.error(err.message);
  const status = err.code === "NOT_FOUND" ? 404 : err.code === "INVALID_ROUTE" ? 400 : 502;
  res.status(status).json({
    success: false,
    error: err.message || "Failed to fetch train data",
    code: err.code || "UPSTREAM_ERROR",
  });
});

startBackgroundWorker(() => {
  pruneCache();
});

app.listen(PORT, () => {
  console.log(`Chennai Suburban Train Tracker: http://localhost:${PORT}`);
  console.log(`Live status:  http://localhost:${PORT}/api/live/40509`);
  console.log(`Between:      http://localhost:${PORT}/api/between?from=MSB&to=CGL`);
  console.log(`Live stream:  http://localhost:${PORT}/api/stream`);
});
