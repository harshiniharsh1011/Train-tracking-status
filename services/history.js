/**
 * In-memory search history (no external database).
 * Keeps the most recent searches while the server is running.
 */

const MAX_ITEMS = 50;
const items = [];

export async function recordSearch(entry) {
  const kind = entry.kind || "live";
  const query = String(entry.query || "");
  const title = String(entry.title || "");
  const now = new Date().toISOString();

  if (items.length > 0 && items[0].kind === kind && items[0].query === query) {
    items[0].title = title;
    if (entry.meta) items[0].meta = entry.meta;
    items[0].created_at = now;
    return items[0];
  }

  const item = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind,
    query,
    title,
    meta: entry.meta || {},
    created_at: now,
  };
  items.unshift(item);
  if (items.length > MAX_ITEMS) items.pop();
  return item;
}

export async function listHistory(limit = 25) {
  return { source: "memory", items: items.slice(0, limit) };
}

export async function clearHistory() {
  items.length = 0;
  return { cleared: true };
}
