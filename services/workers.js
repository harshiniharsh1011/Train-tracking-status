/**
 * Live Users & Background Worker Hub (Server-Sent Events).
 * Tracks connected clients, broadcasts live search activity,
 * and runs a lightweight background worker heartbeat.
 */

const clients = new Set();
const startedAt = Date.now();
const hotTrains = new Map();
const recentActivity = [];

let totalSearches = 0;
let workerTicks = 0;
let lastWorkerRun = new Date().toISOString();

const WORKER_INTERVAL_MS = Math.max(
  5000,
  Number(process.env.WORKER_INTERVAL_MS) || 15000
);

export function getStats() {
  const topTrains = [...hotTrains.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 6)
    .map(([number, info]) => ({ number, ...info }));

  return {
    activeUsers: clients.size,
    totalSearches,
    workerStatus: "running",
    workerTicks,
    workerIntervalMs: WORKER_INTERVAL_MS,
    lastWorkerRun,
    uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
    topTrains,
    recentActivity: recentActivity.slice(0, 12),
  };
}

export function broadcast(eventName, payload) {
  const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    try {
      res.write(frame);
    } catch {
      clients.delete(res);
    }
  }
}

export function registerClient(req, res) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  clients.add(res);
  res.write(`event: stats\ndata: ${JSON.stringify(getStats())}\n\n`);
  broadcast("stats", getStats());

  req.on("close", () => {
    clients.delete(res);
    broadcast("stats", getStats());
  });
}

export function noteActivity({ kind, query, title }) {
  totalSearches += 1;
  const item = {
    kind,
    query,
    title: title || query,
    at: new Date().toISOString(),
  };
  recentActivity.unshift(item);
  if (recentActivity.length > 20) recentActivity.pop();

  if (kind === "live" && /^\d{4,5}$/.test(String(query))) {
    const cur = hotTrains.get(query) || { count: 0, title: title || query };
    cur.count += 1;
    if (title) cur.title = title;
    hotTrains.set(query, cur);
  }

  broadcast("activity", item);
  broadcast("stats", getStats());
}

/** Background worker loop: refreshes heartbeat & prunes stale state */
export function startBackgroundWorker(onTick) {
  const timer = setInterval(async () => {
    workerTicks += 1;
    lastWorkerRun = new Date().toISOString();
    if (typeof onTick === "function") {
      try {
        await onTick();
      } catch {
        // ignore background tick error
      }
    }
    broadcast("stats", getStats());
  }, WORKER_INTERVAL_MS);
  timer.unref?.();
  return timer;
}
