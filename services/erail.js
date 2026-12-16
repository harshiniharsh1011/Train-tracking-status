/**
 * Free public eRail HTTP helpers with short TTL caching
 * and station coordinate enrichment for 3D map tracking.
 */
import { findStationCoords } from "./stations.js";
import {
  isSupportedChennaiSuburbanSearch,
  normalizeChennaiSuburbanType,
} from "./suburban.js";
import { getSuburbanJourneyFare } from "./fare.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const cache = new Map();

function getCached(key) {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    cache.delete(key);
    return null;
  }
  return hit.value;
}

function setCached(key, value, ttlMs) {
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function pruneCache() {
  const now = Date.now();
  for (const [k, v] of cache.entries()) {
    if (now > v.expiresAt) cache.delete(k);
  }
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml" },
  });
  if (!res.ok) {
    throw new Error(`Upstream HTTP ${res.status} for ${url}`);
  }
  return res.text();
}

/** eRail returns trains as ^number~name~from~code~to~code~... chunks */
function parseTrainChunks(raw) {
  return raw
    .split("^")
    .slice(1)
    .map((chunk) => {
      const p = chunk.split("~");
      if (!p[0] || !/^\d+$/.test(p[0])) return null;
      const fromCode = p[3] || "";
      const toCode = p[5] || "";
      const fromGeo = findStationCoords(fromCode) || findStationCoords(p[2]);
      const toGeo = findStationCoords(toCode) || findStationCoords(p[4]);
      const type =
        normalizeChennaiSuburbanType(p[32], fromCode, toCode) ||
        parseTrainType(p[32], p[1] || "");
      return {
        number: p[0],
        name: p[1] || "",
        from: {
          name: p[2] || "",
          code: fromCode,
          lat: fromGeo?.lat ?? null,
          lng: fromGeo?.lng ?? null,
        },
        to: {
          name: p[4] || "",
          code: toCode,
          lat: toGeo?.lat ?? null,
          lng: toGeo?.lng ?? null,
        },
        departure: (p[10] || "").replace(".", ":"),
        arrival: (p[11] || "").replace(".", ":"),
        duration: (p[12] || "").replace(".", ":"),
        runsOn: decodeRunsOn(p[13] || ""),
        type,
      };
    })
    .filter(Boolean);
}

function parseTrainType(rawType, name) {
  const cleaned = String(rawType || "").trim().replace(/_/g, " ");
  if (
    cleaned &&
    /^[A-Za-z][A-Za-z\s/-]*$/.test(cleaned) &&
    !/^(first|last)$/i.test(cleaned)
  ) {
    return cleaned.toUpperCase();
  }
  return inferTrainType(name || "");
}

function inferTrainType(name) {
  const n = name.toUpperCase();
  if (n.includes("VANDE BHARAT")) return "VANDE BHARAT";
  if (n.includes("RAJDHANI") || n.includes("RAJ")) return "RAJDHANI";
  if (n.includes("SHATABDI")) return "SHATABDI";
  if (n.includes("DURONTO")) return "DURONTO";
  if (n.includes("SF")) return "SUPERFAST";
  if (n.includes("MAIL")) return "MAIL";
  return "EXPRESS";
}

function decodeRunsOn(mask) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  if (!mask || mask.length < 7) return [];
  return days.filter((_, i) => mask[i] === "1");
}

function getIndiaTimeParts(now) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const value = (type) => parts.find((part) => part.type === type)?.value || "";
  return {
    weekday: value("weekday"),
    hour: Number(value("hour")),
    minute: Number(value("minute")),
    second: Number(value("second")),
  };
}

function departureMinutes(departure) {
  const match = String(departure || "").match(/^(\d{1,2})[:.](\d{2})$/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function getNext12HoursTrains(trains, now = new Date()) {
  const india = getIndiaTimeParts(now);
  const currentSeconds = india.hour * 3600 + india.minute * 60 + india.second;
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const currentDayIndex = days.indexOf(india.weekday);
  const matches = [];

  for (const train of trains || []) {
    const departure = departureMinutes(train.departure);
    if (departure === null) continue;
    let secondsFromNow = departure * 60 - currentSeconds;
    if (secondsFromNow <= 0) secondsFromNow += 24 * 60 * 60;
    if (secondsFromNow > 12 * 60 * 60) continue;

    const dayOffset = Math.floor((currentSeconds + secondsFromNow) / (24 * 60 * 60));
    const candidateDay = currentDayIndex >= 0
      ? days[(currentDayIndex + dayOffset) % 7]
      : null;
    if (
      candidateDay &&
      (train.runsOn || []).length > 0 &&
      !(train.runsOn || []).includes(candidateDay)
    ) continue;
    matches.push({ ...train, departureInMinutes: secondsFromNow / 60 });
  }

  matches.sort((a, b) => a.departureInMinutes - b.departureInMinutes);
  const start = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
  const endDate = new Date(now.getTime() + 12 * 60 * 60 * 1000);
  const end = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(endDate);

  return {
    trains: matches,
    window: { start, end, timezone: "Asia/Kolkata", hours: 12 },
  };
}

export async function getTrainByNumber(trainNumber) {
  const key = `train:${trainNumber}`;
  const cached = getCached(key);
  if (cached) return cached;

  const url = `https://erail.in/rail/getTrains.aspx?TrainNo=${encodeURIComponent(trainNumber)}`;
  const raw = await fetchText(url);
  const trains = parseTrainChunks(raw);
  const train = trains.find((t) => t.number === String(trainNumber));
  if (!train || train.type !== "Suburban") {
    const err = new Error(`Train ${trainNumber} is not a supported Chennai suburban train`);
    err.code = "NOT_FOUND";
    throw err;
  }
  const result = { ...train, sourceUrl: url };
  setCached(key, result, 10 * 60 * 1000);
  return result;
}

export async function getTrainsBetween(from, to) {
  const f = String(from).trim().toUpperCase();
  const t = String(to).trim().toUpperCase();
  if (!isSupportedChennaiSuburbanSearch(f, t)) {
    const err = new Error("Search is limited to Chennai suburban-area stations");
    err.code = "INVALID_ROUTE";
    throw err;
  }

  const now = new Date();
  const key = `between:${f}:${t}:${Math.floor(now.getTime() / (5 * 60 * 1000))}`;
  const cached = getCached(key);
  if (cached) {
    const next12Hours = getNext12HoursTrains(cached.trains, now);
    return {
      ...cached,
      next12Hours: next12Hours.trains,
      next12Window: next12Hours.window,
    };
  }

  const url =
    `https://erail.in/rail/getTrains.aspx?Station_From=${encodeURIComponent(f)}` +
    `&Station_To=${encodeURIComponent(t)}&DataSource=0&Language=0`;
  const raw = await fetchText(url);
  const trains = parseTrainChunks(raw).filter((train) => train.type === "Suburban");
  const fare = getSuburbanJourneyFare(f, t);
  const next12Hours = getNext12HoursTrains(trains, now);
  const result = {
    from: f,
    to: t,
    fromGeo: findStationCoords(f),
    toGeo: findStationCoords(t),
    fare,
    count: trains.length,
    trains,
    next12Hours: next12Hours.trains,
    next12Window: next12Hours.window,
    sourceUrl: url,
  };
  setCached(key, result, 5 * 60 * 1000);
  return result;
}

export async function getLiveStatus(trainNumber, fromCode, options = {}) {
  const key = `live:${trainNumber}:${fromCode || ""}`;
  if (!options.fresh) {
    const cached = getCached(key);
    if (cached) return { ...cached, cached: true };
  }

  let info = null;
  let from = fromCode;
  try {
    info = await getTrainByNumber(trainNumber);
    if (!from) from = info.from.code;
  } catch {
    from = from || "";
  }

  const date = formatErailDate(new Date());
  const qs = from ? `?from=${encodeURIComponent(from)}&date=${encodeURIComponent(date)}` : "";
  const url = `https://erail.in/train-running-status/${encodeURIComponent(trainNumber)}${qs}`;
  const html = await fetchText(url);

  const title = textBetween(html, "<title>", "</title>").replace(/\s+/g, " ").trim();
  const position = attrText(html, "ls-pos");
  const updated = attrText(html, "ls-upd");
  const delayStatus = attrText(html, "ls-st");
  const nextStopMatch = html.match(
    /class='ls-next'><span>Next stop<\/span><b>([^<]+)<\/b><em>([^<]*)<\/em>/i
  );
  const nextStop = nextStopMatch
    ? { name: nextStopMatch[1].trim(), distance: nextStopMatch[2].trim() }
    : null;

  const stops = [];
  const stopRe =
    /<li class='ls-stop([^']*)'>[\s\S]*?<div class='ls-time'>([\s\S]*?)<\/div>[\s\S]*?<div class='ls-info'><b>([^<]+)<\/b>([\s\S]*?)<\/div><\/li>/gi;
  let m;
  while ((m = stopRe.exec(html)) && stops.length < 100) {
    const flags = m[1];
    const timeHtml = m[2];
    const station = m[3].trim();
    const metaHtml = m[4];
    const scheduled = stripTags(timeHtml.match(/<b[^>]*>([^<]*)<\/b>/)?.[1] || "");
    const actual = stripTags(timeHtml.match(/<span[^>]*>([^<]*)<\/span>/)?.[1] || "");
    const delay = stripTags(metaHtml.match(/class='ls-dl'[^>]*>([^<]*)</)?.[1] || "");
    const platform = stripTags(metaHtml.match(/>PF\s*([^<]+)</)?.[1] || "");
    const isLive = isIntermediateLiveRow(station, flags);
    const geo = isLive ? findLiveRowCoords(station) : findStationCoords(station);
    stops.push({
      station,
      code: geo?.code || null,
      lat: geo?.lat ?? null,
      lng: geo?.lng ?? null,
      scheduled,
      actual: actual || null,
      delay: delay || null,
      platform: platform || null,
      passed: flags.includes("ls-done"),
      current: flags.includes("ls-target"),
      isLive,
    });
  }

  // Ensure route has coordinates even if intermediate stops weren't in dictionary
  interpolateStopCoordinates(stops, info);

  // Compute exact live position (refining intermediate live rows with nextStop distance)
  const livePosition = computeLivePosition(stops, { position, nextStop });

  if (!position && !title.includes(String(trainNumber))) {
    const err = new Error(`Live status not available for train ${trainNumber}`);
    err.code = "NOT_FOUND";
    throw err;
  }

  const realStops = stops.filter((s) => !s.isLive);
  const passedCount = realStops.filter((s) => s.passed).length;
  const progressPercent = realStops.length
    ? Math.min(100, Math.round((passedCount / realStops.length) * 100))
    : 0;

  const result = {
    trainNumber: String(trainNumber),
    trainName: info?.name || title.replace(/Running Status/i, "").trim(),
    from: info?.from || null,
    to: info?.to || null,
    runsOn: info?.runsOn || [],
    type: info?.type || "EXPRESS",
    title,
    delayStatus: delayStatus || "Running",
    updated: updated || null,
    position: position || null,
    nextStop,
    livePosition,
    progressPercent,
    stops,
    sourceUrl: url,
    cached: false,
  };

  setCached(key, result, 30 * 1000);
  return result;
}

function isIntermediateLiveRow(station, flags = "") {
  if (/ls-(cur|live)/i.test(flags)) return true;
  return /^(Departed from|Arrived at|Crossed|Running near|Left|Reached|At\s)/i.test(station);
}

/** Try to resolve coordinates if the intermediate live row mentions a known station name or (CODE) */
function findLiveRowCoords(label) {
  const codeMatch = /\(([A-Z]{2,5})\)/.exec(label);
  if (codeMatch) {
    const byCode = findStationCoords(codeMatch[1]);
    if (byCode) return byCode;
  }
  const nameMatch = /^(?:Departed from|Arrived at|Crossed|Running near|Left|Reached|At)\s+([^(]+?)(?:\s*\(|\s+at\s+\d|$)/i.exec(label);
  if (nameMatch) {
    const byName = findStationCoords(nameMatch[1].trim());
    if (byName) return byName;
  }
  return null;
}

function haversineKm(a, b) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

function parseDistanceKm(distanceStr) {
  const m = /(\d+(?:\.\d+)?)\s*km/i.exec(String(distanceStr || ""));
  return m ? Number(m[1]) : null;
}

/**
 * Determine the train's exact live reported coordinate along the route.
 * Priority:
 *  1. Intermediate live status row (e.g. "Departed from DAHANU ROAD(DRD) at ..."),
 *     using its known station coords or distance-weighted interpolation to nextStop.
 *  2. Last passed stop (optionally refined toward next stop if nextStop distance is known).
 *  3. Stop marked current, or origin stop as fallback.
 */
function computeLivePosition(stops, { position, nextStop }) {
  if (!stops.length) return null;

  const liveIdx = stops.findIndex((s) => s.isLive);
  if (liveIdx >= 0) {
    const liveRow = stops[liveIdx];

    // If the live row wasn't matched to an exact station in our dictionary,
    // refine its coordinate between the previous and next stops using nextStop.distance.
    if (!liveRow.code) {
      const prev = findNeighborWithCoords(stops, liveIdx, -1);
      const next = findNeighborWithCoords(stops, liveIdx, 1);
      const distKm = parseDistanceKm(nextStop?.distance);
      if (prev && next && distKm != null) {
        const segKm = haversineKm(prev, next);
        if (segKm > 0.5) {
          // Rail track distance is typically ~1.12x straight-line haversine distance
          const estRailKm = segKm * 1.12;
          const t =
            distKm === 0
              ? 1
              : Math.min(0.96, Math.max(0.04, 1 - distKm / Math.max(estRailKm, distKm)));
          liveRow.lat = Number((prev.lat + (next.lat - prev.lat) * t).toFixed(4));
          liveRow.lng = Number((prev.lng + (next.lng - prev.lng) * t).toFixed(4));
        }
      }
    }

    if (liveRow.lat != null && liveRow.lng != null) {
      return {
        lat: liveRow.lat,
        lng: liveRow.lng,
        label: liveRow.station || position || "Live position",
        stopIndex: liveIdx,
        isIntermediate: true,
      };
    }
  }

  // Fallback: last passed stop
  let lastPassedIdx = -1;
  for (let i = stops.length - 1; i >= 0; i--) {
    if (stops[i].passed && stops[i].lat != null && stops[i].lng != null) {
      lastPassedIdx = i;
      break;
    }
  }

  if (lastPassedIdx >= 0) {
    const s = stops[lastPassedIdx];
    return {
      lat: s.lat,
      lng: s.lng,
      label: position || s.station,
      stopIndex: lastPassedIdx,
      isIntermediate: false,
    };
  }

  // Fallback: current stop or first stop with coordinates
  const curIdx = stops.findIndex((s) => s.current && s.lat != null && s.lng != null);
  const fallbackIdx = curIdx >= 0 ? curIdx : stops.findIndex((s) => s.lat != null && s.lng != null);
  if (fallbackIdx < 0) return null;
  const fallback = stops[fallbackIdx];
  return {
    lat: fallback.lat,
    lng: fallback.lng,
    label: position || fallback.station,
    stopIndex: fallbackIdx,
    isIntermediate: false,
  };
}

function findNeighborWithCoords(stops, idx, dir) {
  for (let i = idx + dir; i >= 0 && i < stops.length; i += dir) {
    if (!stops[i].isLive && stops[i].lat != null && stops[i].lng != null) {
      return stops[i];
    }
  }
  return null;
}

/** Linearly interpolate missing lat/lng between known anchor stops so the 3D map always renders a smooth route */
function interpolateStopCoordinates(stops, info) {
  if (!stops.length) return;
  if (stops[0].lat == null && info?.from?.lat != null) {
    stops[0].lat = info.from.lat;
    stops[0].lng = info.from.lng;
    stops[0].code = info.from.code;
  }
  const last = stops[stops.length - 1];
  if (last.lat == null && info?.to?.lat != null) {
    last.lat = info.to.lat;
    last.lng = info.to.lng;
    last.code = info.to.code;
  }

  const anchors = [];
  stops.forEach((s, i) => {
    if (s.lat != null && s.lng != null) anchors.push(i);
  });
  if (anchors.length < 2) return;

  for (let a = 0; a < anchors.length - 1; a++) {
    const i1 = anchors[a];
    const i2 = anchors[a + 1];
    const s1 = stops[i1];
    const s2 = stops[i2];
    const span = i2 - i1;
    for (let k = i1 + 1; k < i2; k++) {
      const t = (k - i1) / span;
      stops[k].lat = Number((s1.lat + (s2.lat - s1.lat) * t).toFixed(4));
      stops[k].lng = Number((s1.lng + (s2.lng - s1.lng) * t).toFixed(4));
    }
  }
}

function formatErailDate(d) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const dd = String(d.getDate()).padStart(2, "0");
  return `${dd}-${months[d.getMonth()]}-${d.getFullYear()}`;
}

function textBetween(html, start, end) {
  const i = html.indexOf(start);
  if (i < 0) return "";
  const j = html.indexOf(end, i + start.length);
  if (j < 0) return "";
  return html.slice(i + start.length, j);
}

function attrText(html, className) {
  const re = new RegExp(`class='[^']*${className}[^']*'[^>]*>([^<]+)`, "i");
  return (html.match(re)?.[1] || "").trim();
}

function stripTags(s) {
  return String(s || "").replace(/<[^>]+>/g, "").trim();
}
