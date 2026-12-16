/* RailPulse — Chennai Suburban Train Tracker
 * Open-source MapLibre GL + OpenFreeMap tiles (no API key).
 * Anchors the train icon at its exact live reported location and glides smoothly on live updates.
 */

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const enc = encodeURIComponent;

const PANEL_META = {
  live: { title: "Chennai Suburban Status", sub: "Live local EMU and MRTS running status" },
  between: { title: "Chennai Suburban Routes", sub: "Search local station pairs" },
  history: { title: "Search History", sub: "Re-open recent train and route lookups" },
  activity: { title: "Network Monitor", sub: "Live connected users & background worker" },
};

/* ---------------- state ---------------- */
let map = null;
let mapReady = false;
const mapQueue = [];
let pulseFrame = null;
let tweenFrame = null;
let is3D = true;
let lastCoords = [];
let lastTrainNumber = null;
let currentTrainCoord = null;
let refreshTimer = null;
let currentTrain = null;
let lastLiveData = null;
let activeTab = "live";
let stopFilter = "all";
let betweenData = null;

/* ---------------- helpers ---------------- */
async function api(url) {
  const res = await fetch(url);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json;
}

const fc = (features) => ({ type: "FeatureCollection", features });
const lineFeat = (coords) => ({ type: "Feature", geometry: { type: "LineString", coordinates: coords }, properties: {} });
const ptFeat = (coord, props) => ({ type: "Feature", geometry: { type: "Point", coordinates: coord }, properties: props });
const isDelayed = (txt) => !!txt && !/on time/i.test(txt);
const toMinutes = (hhmm) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : 99999;
};
const onMapReady = (fn) => (mapReady ? fn() : mapQueue.push(fn));

/* ---------------- map ---------------- */
function initMap() {
  map = new maplibregl.Map({
    container: "map",
    style: "https://tiles.openfreemap.org/styles/liberty",
    center: [80.27, 13.08],
    zoom: 8,
    pitch: 42,
    bearing: -8,
    maxPitch: 70,
  });
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");

  map.on("load", () => {
    map.addSource("between", { type: "geojson", data: fc([]) });
    map.addLayer({
      id: "between-line", type: "line", source: "between",
      paint: { "line-color": "#1d4ed8", "line-width": 3, "line-dasharray": [2, 2] },
    });

    map.addSource("route", { type: "geojson", data: fc([]) });
    map.addLayer({
      id: "route-casing", type: "line", source: "route",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#ffffff", "line-width": 8.5, "line-opacity": 0.92 },
    });

    map.addSource("route-upcoming", { type: "geojson", data: fc([]) });
    map.addLayer({
      id: "route-upcoming-line", type: "line", source: "route-upcoming",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#60a5fa",
        "line-width": 4,
        "line-opacity": 0.88,
        "line-dasharray": [2.2, 1.8],
      },
    });

    map.addSource("route-passed", { type: "geojson", data: fc([]) });
    map.addLayer({
      id: "route-passed-line", type: "line", source: "route-passed",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#1d4ed8",
        "line-width": 5,
        "line-opacity": 0.98,
      },
    });

    map.addSource("stops", { type: "geojson", data: fc([]) });
    map.addLayer({
      id: "stops-dots", type: "circle", source: "stops",
      paint: {
        "circle-radius": 5,
        "circle-color": ["case", ["get", "passed"], "#1d4ed8", "#ffffff"],
        "circle-stroke-width": 2,
        "circle-stroke-color": "#1d4ed8",
      },
    });
    map.addLayer({
      id: "stops-label", type: "symbol", source: "stops",
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["Noto Sans Regular"],
        "text-size": 11,
        "text-offset": [0, 1.3],
        "text-anchor": "top",
      },
      paint: {
        "text-color": "#0f172a",
        "text-halo-color": "#ffffff",
        "text-halo-width": 1.8,
      },
    });

    map.addSource("train", { type: "geojson", data: fc([]) });
    map.addImage("train-badge", createTrainIcon(), { pixelRatio: 2 });
    map.addLayer({
      id: "train-glow", type: "circle", source: "train",
      paint: {
        "circle-radius": 22,
        "circle-color": "#1d4ed8",
        "circle-opacity": 0.18,
        "circle-stroke-width": 2,
        "circle-stroke-color": "#1d4ed8",
      },
    });
    map.addLayer({
      id: "train-icon", type: "symbol", source: "train",
      layout: {
        "icon-image": "train-badge",
        "icon-size": 1,
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
      },
    });

    mapReady = true;
    mapQueue.splice(0).forEach((fn) => fn());
  });
}

function createTrainIcon() {
  const size = 76;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  ctx.beginPath();
  ctx.arc(38, 38, 31, 0, Math.PI * 2);
  ctx.fillStyle = "#1d4ed8";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(23, 18, 30, 31, 6);
  ctx.fill();

  ctx.fillStyle = "#1d4ed8";
  ctx.beginPath();
  ctx.roundRect(27, 22, 22, 12, 3);
  ctx.fill();

  ctx.fillStyle = "#1d4ed8";
  ctx.beginPath();
  ctx.arc(29, 41, 2.8, 0, Math.PI * 2);
  ctx.arc(47, 41, 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(28, 51);
  ctx.lineTo(23, 57);
  ctx.moveTo(48, 51);
  ctx.lineTo(53, 57);
  ctx.moveTo(25, 55);
  ctx.lineTo(51, 55);
  ctx.stroke();

  return ctx.getImageData(0, 0, size, size);
}

function fitTo(coords) {
  if (!coords.length) return;
  lastCoords = coords;
  const bounds = coords.reduce(
    (b, c) => b.extend(c),
    new maplibregl.LngLatBounds(coords[0], coords[0])
  );
  map.fitBounds(bounds, { padding: 80, pitch: is3D ? 42 : 0, duration: 850, maxZoom: 9 });
}

function showTrainMarker(coord) {
  if (!mapReady) return;
  const src = map.getSource("train");
  if (src) src.setData(fc([ptFeat(coord, {})]));
}

function removeTrainMarker() {
  stopPulse();
  stopTween();
  currentTrainCoord = null;
  if (!mapReady) return;
  const src = map.getSource("train");
  if (src) src.setData(fc([]));
}

/** Gentle pulsing radar ring around the anchored live train marker */
function startPulse() {
  if (pulseFrame) return;
  const PERIOD_MS = 2200;
  const tick = (now) => {
    if (mapReady && map.getLayer("train-glow")) {
      const phase = (now % PERIOD_MS) / PERIOD_MS; // 0..1
      const wave = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2); // smooth 0..1..0
      map.setPaintProperty("train-glow", "circle-radius", 18 + wave * 12);
      map.setPaintProperty("train-glow", "circle-opacity", 0.24 - wave * 0.17);
      map.setPaintProperty("train-glow", "circle-stroke-opacity", 0.85 - wave * 0.65);
    }
    pulseFrame = requestAnimationFrame(tick);
  };
  pulseFrame = requestAnimationFrame(tick);
}

function stopPulse() {
  if (pulseFrame) cancelAnimationFrame(pulseFrame);
  pulseFrame = null;
}

function stopTween() {
  if (tweenFrame) cancelAnimationFrame(tweenFrame);
  tweenFrame = null;
}

function coordDist(a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return Math.hypot(dx, dy);
}

/** Project a [lng, lat] point onto a polyline and return its distance from start */
function projectOntoRoute(coord, routeCoords) {
  let bestDistSq = Infinity;
  let bestAlong = 0;
  let cum = 0;
  for (let i = 0; i < routeCoords.length - 1; i++) {
    const a = routeCoords[i];
    const b = routeCoords[i + 1];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const lenSq = dx * dx + dy * dy;
    const segLen = Math.sqrt(lenSq);
    const t = lenSq > 0 ? Math.max(0, Math.min(1, ((coord[0] - a[0]) * dx + (coord[1] - a[1]) * dy) / lenSq)) : 0;
    const px = a[0] + dx * t;
    const py = a[1] + dy * t;
    const dSq = (coord[0] - px) ** 2 + (coord[1] - py) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestAlong = cum + segLen * t;
    }
    cum += segLen;
  }
  return bestAlong;
}

/** Sample a [lng, lat] coordinate at distance `targetDist` along a polyline */
function sampleAlongRoute(routeCoords, targetDist) {
  if (targetDist <= 0) return routeCoords[0];
  let cum = 0;
  for (let i = 0; i < routeCoords.length - 1; i++) {
    const a = routeCoords[i];
    const b = routeCoords[i + 1];
    const segLen = coordDist(a, b);
    if (cum + segLen >= targetDist && segLen > 0) {
      const t = (targetDist - cum) / segLen;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    cum += segLen;
  }
  return routeCoords[routeCoords.length - 1];
}

/** Smoothly glide the train icon along the route from its previous live position to the new live position */
function glideTrainAlongRoute(fromCoord, toCoord, routeCoords) {
  stopTween();
  if (coordDist(fromCoord, toCoord) < 1e-5) {
    currentTrainCoord = toCoord;
    showTrainMarker(toCoord);
    return;
  }

  const DURATION_MS = 1800;
  const useRoute = routeCoords && routeCoords.length >= 2;
  const dFrom = useRoute ? projectOntoRoute(fromCoord, routeCoords) : 0;
  const dTo = useRoute ? projectOntoRoute(toCoord, routeCoords) : 0;
  const t0 = performance.now();

  const tick = (now) => {
    const raw = Math.min(1, (now - t0) / DURATION_MS);
    // Ease-in-out cubic
    const ease = raw < 0.5 ? 4 * raw * raw * raw : 1 - (-2 * raw + 2) ** 3 / 2;
    let pos;
    if (raw >= 1) {
      pos = toCoord;
    } else if (useRoute && Math.abs(dTo - dFrom) > 1e-5) {
      pos = sampleAlongRoute(routeCoords, dFrom + (dTo - dFrom) * ease);
    } else {
      pos = [
        fromCoord[0] + (toCoord[0] - fromCoord[0]) * ease,
        fromCoord[1] + (toCoord[1] - fromCoord[1]) * ease,
      ];
    }
    currentTrainCoord = pos;
    showTrainMarker(pos);
    if (raw < 1) {
      tweenFrame = requestAnimationFrame(tick);
    } else {
      tweenFrame = null;
    }
  };
  tweenFrame = requestAnimationFrame(tick);
}

/** Resolve the exact live coordinate and index from API data (with frontend fallback) */
function resolveLivePosition(d, stopsWithCoords) {
  if (d.livePosition && d.livePosition.lat != null && d.livePosition.lng != null) {
    const idx = stopsWithCoords.findIndex(
      (s) => s.isLive || (s.lat === d.livePosition.lat && s.lng === d.livePosition.lng)
    );
    return {
      coord: [d.livePosition.lng, d.livePosition.lat],
      stopIndex: idx,
      label: d.livePosition.label || d.position || "",
    };
  }

  // Fallback if livePosition wasn't provided
  const liveRowIdx = stopsWithCoords.findIndex(
    (s) => s.isLive || /^(Departed from|Arrived at|Crossed|Running near|Left|Reached|At\s)/i.test(s.station)
  );
  if (liveRowIdx >= 0) {
    const s = stopsWithCoords[liveRowIdx];
    return { coord: [s.lng, s.lat], stopIndex: liveRowIdx, label: s.station };
  }

  for (let i = stopsWithCoords.length - 1; i >= 0; i--) {
    if (stopsWithCoords[i].passed) {
      const s = stopsWithCoords[i];
      return { coord: [s.lng, s.lat], stopIndex: i, label: d.position || s.station };
    }
  }

  const curIdx = stopsWithCoords.findIndex((s) => s.current);
  const idx = curIdx >= 0 ? curIdx : 0;
  const s = stopsWithCoords[idx];
  return s ? { coord: [s.lng, s.lat], stopIndex: idx, label: d.position || s.station } : null;
}

function clearLiveMap() {
  onMapReady(() => {
    lastTrainNumber = null;
    lastCoords = [];
    removeTrainMarker();
    map.getSource("route").setData(fc([]));
    map.getSource("route-passed").setData(fc([]));
    map.getSource("route-upcoming").setData(fc([]));
    map.getSource("stops").setData(fc([]));
  });
}

/* ---------------- LIVE tab ---------------- */
async function trackTrain(num) {
  const number = String(num).trim();
  if (!/^\d{4,5}$/.test(number)) {
    setTab("live");
    $("liveSummary").hidden = false;
    $("liveSummary").innerHTML = `<div class="delay-text">Please enter a valid 4 or 5-digit Chennai suburban train number.</div>`;
    return;
  }
  $("trainNo").value = number;
  setTab("live");
  clearInterval(refreshTimer);
  refreshTimer = null;
  $("liveSummary").hidden = false;
  $("liveSummary").innerHTML = `<div class="meta-line" style="margin:0">Loading live status for train ${esc(number)}…</div>`;
  $("liveStops").innerHTML = "";
  try {
    const { data } = await api(`/api/live/${enc(number)}`);
    currentTrain = number;
    lastLiveData = data;
    renderLive(data);
    scheduleRefresh();
  } catch (err) {
    currentTrain = null;
    lastLiveData = null;
    clearInterval(refreshTimer);
    refreshTimer = null;
    $("hudTrain").hidden = true;
    $("hudTrain").textContent = "";
    clearLiveMap();
    $("liveSummary").innerHTML = `<div class="delay-text">${esc(err.message)}</div>`;
  }
}

function scheduleRefresh() {
  clearInterval(refreshTimer);
  refreshTimer = null;
  if ($("autoRefresh").checked && currentTrain && activeTab === "live") {
    refreshTimer = setInterval(() => {
      if (currentTrain && activeTab === "live") trackQuiet(currentTrain);
    }, 30000);
  }
}

async function trackQuiet(num, { fresh = false } = {}) {
  if (activeTab !== "live") return false;
  try {
    const params = new URLSearchParams({ silent: "1" });
    if (fresh) params.set("fresh", "1");
    const { data } = await api(`/api/live/${enc(num)}?${params.toString()}`);
    if (activeTab !== "live") return false;
    lastLiveData = data;
    renderLive(data, { isRefresh: true });
    return true;
  } catch {
    /* keep last good data */
    return false;
  }
}

function renderLive(d, { isRefresh = false } = {}) {
  const stops = d.stops.filter((s) => s.lat != null && s.lng != null);
  const coords = stops.map((s) => [s.lng, s.lat]);
  const delayed = isDelayed(d.delayStatus);
  const updatedText = d.updated
    ? d.updated.startsWith("Updated") ? d.updated : `Updated ${d.updated}`
    : "Live";

  $("liveSummary").hidden = false;
  $("liveSummary").innerHTML = `
    <div class="sum-top">
      <div>
        <span class="train-code">${esc(d.trainNumber)}</span>
        <span class="train-title">${esc(d.trainName)}</span>
      </div>
      <span class="status-pill ${delayed ? "late" : "ok"}">${esc(d.delayStatus)}</span>
    </div>
    ${
      d.from && d.to
        ? `<div class="route-endpoints">${esc(d.from.name)} (${esc(d.from.code)}) → ${esc(d.to.name)} (${esc(d.to.code)})</div>`
        : ""
    }
    <div class="days-row">
      <span class="day-chip type">${esc(d.type)}</span>
      ${(d.runsOn || []).map((x) => `<span class="day-chip">${esc(x)}</span>`).join("")}
    </div>
    ${d.position ? `<div class="pos-box">${esc(d.position)}</div>` : ""}
    <div class="progress-wrap">
      <div class="progress-track"><div class="progress-fill" style="width:${d.progressPercent}%"></div></div>
      <div class="progress-meta">
        <span>${d.progressPercent}% completed · ${esc(updatedText)}</span>
        <span>Next: ${esc(d.nextStop?.name || "—")} ${esc(d.nextStop?.distance || "")}</span>
      </div>
    </div>`;

  $("hudTrain").hidden = false;
  $("hudTrain").textContent = `${d.trainNumber} ${d.trainName} · ${d.delayStatus}`;

  renderStopList(d);

  onMapReady(() => {
    const live = resolveLivePosition(d, stops);
    const sameTrain = lastTrainNumber === d.trainNumber && currentTrainCoord != null;

    // Split route into passed (solid deep blue) and upcoming (dashed lighter blue)
    let passedCoords = [];
    let upcomingCoords = coords;
    if (live && coords.length > 1) {
      if (live.stopIndex >= 0) {
        passedCoords = coords.slice(0, live.stopIndex + 1);
        upcomingCoords = coords.slice(live.stopIndex);
      } else {
        let lastPassedIdx = -1;
        for (let i = stops.length - 1; i >= 0; i--) {
          if (stops[i].passed) {
            lastPassedIdx = i;
            break;
          }
        }
        passedCoords = lastPassedIdx >= 0 ? [...coords.slice(0, lastPassedIdx + 1), live.coord] : [];
        upcomingCoords = [live.coord, ...coords.slice(lastPassedIdx + 1)];
      }
    }

    map.getSource("between").setData(fc([]));
    map.getSource("route").setData(fc(coords.length > 1 ? [lineFeat(coords)] : []));
    map.getSource("route-passed").setData(fc(passedCoords.length > 1 ? [lineFeat(passedCoords)] : []));
    map.getSource("route-upcoming").setData(fc(upcomingCoords.length > 1 ? [lineFeat(upcomingCoords)] : []));

    // Show station dots & labels only for actual stations (keep live icon unobstructed)
    const stationStops = stops.filter((s) => !s.isLive);
    map.getSource("stops").setData(
      fc(stationStops.map((s) => ptFeat([s.lng, s.lat], { name: s.station, passed: s.passed })))
    );

    if (!sameTrain || !isRefresh) {
      fitTo(coords);
    }

    if (live) {
      if (sameTrain) {
        glideTrainAlongRoute(currentTrainCoord, live.coord, coords);
      } else {
        stopTween();
        currentTrainCoord = live.coord;
        showTrainMarker(live.coord);
      }
      lastTrainNumber = d.trainNumber;
      startPulse();
    } else {
      lastTrainNumber = null;
      removeTrainMarker();
    }
  });
}

function renderStopList(d) {
  const rows = d.stops.filter((s) =>
    stopFilter === "all" ? true : stopFilter === "passed" ? s.passed : !s.passed
  );
  $("liveStops").innerHTML =
    rows
      .map((s) => {
        const timeText = [s.scheduled, s.actual].filter(Boolean).map(esc).join(" → ");
        const delayHtml = s.delay ? `<span class="delay-text">${esc(s.delay)}</span>` : "";
        const subHtml = [timeText, delayHtml].filter(Boolean).join(" · ");
        return `
      <div class="stop-row ${s.isLive ? "live" : ""} ${s.current ? "cur" : ""} ${s.passed ? "done" : ""}">
        <div class="stop-rail"><span class="stop-dot"></span></div>
        <div>
          <div class="stop-name">${esc(s.station)}</div>
          <div class="stop-sub">${subHtml}</div>
        </div>
        <div>${s.platform ? `<span class="pf-badge">PF ${esc(s.platform)}</span>` : ""}</div>
      </div>`;
      })
      .join("") || `<p class="meta-line">No stops for this filter.</p>`;
}

$("liveForm").addEventListener("submit", (e) => {
  e.preventDefault();
  trackTrain($("trainNo").value);
});

document.querySelectorAll("[data-quick]").forEach((btn) =>
  btn.addEventListener("click", () => trackTrain(btn.dataset.quick))
);

document.querySelectorAll("#stopFilter .seg").forEach((btn) =>
  btn.addEventListener("click", () => {
    document.querySelectorAll("#stopFilter .seg").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    stopFilter = btn.dataset.f;
    if (lastLiveData) renderStopList(lastLiveData);
  })
);

$("autoRefresh").addEventListener("change", scheduleRefresh);

/* ---------------- BETWEEN tab ---------------- */
let stationTimer = null;
let fareTimer = null;
let fareRequestId = 0;

function renderRouteFare(fare, status = "") {
  const container = $("routeFare");
  if (!fare && !status) {
    container.hidden = true;
    container.innerHTML = "";
    return;
  }

  container.hidden = false;
  if (status) {
    container.innerHTML = `<div class="fare-heading"><span class="fare-icon">₹</span><div><strong>Journey fare</strong><small>${esc(status)}</small></div></div>`;
    return;
  }

  container.innerHTML = `
    <div class="fare-heading">
      <span class="fare-icon">₹</span>
      <div><strong>Estimated one-way fare</strong><small>${esc(fare.from)} → ${esc(fare.to)} · ${esc(fare.distanceKm)} km</small></div>
    </div>
    <div class="fare-options">
      ${fare.classes.map((item) => `
        <div class="fare-option">
          <span>${esc(item.name)}</span>
          <strong>₹${esc(item.price)}</strong>
        </div>`).join("")}
    </div>
    <p class="fare-disclaimer">${esc(fare.note || "Fare estimate; confirm with the railway before travel.")}</p>`;
}

function updateRouteFare() {
  clearTimeout(fareTimer);
  const from = $("fromStn").value.trim().toUpperCase();
  const to = $("toStn").value.trim().toUpperCase();
  const requestId = ++fareRequestId;
  if (!from || !to || from === to) {
    renderRouteFare(null);
    return;
  }

  renderRouteFare(null, "Updating for your selected stations…");
  fareTimer = setTimeout(async () => {
    try {
      const { data } = await api(`/api/fare?from=${enc(from)}&to=${enc(to)}`);
      if (requestId === fareRequestId) renderRouteFare(data);
    } catch (err) {
      if (requestId === fareRequestId) renderRouteFare(null, err.message);
    }
  }, 220);
}

function wireStationInput(id) {
  $(id).addEventListener("input", () => {
    updateRouteFare();
    clearTimeout(stationTimer);
    stationTimer = setTimeout(async () => {
      try {
        const { data } = await api(`/api/stations?q=${enc($(id).value)}&limit=10`);
        $("stationList").innerHTML = data
          .map((s) => `<option value="${esc(s.code)}">${esc(s.name)} (${esc(s.state)})</option>`)
          .join("");
      } catch {
        /* ignore */
      }
    }, 180);
  });
}
wireStationInput("fromStn");
wireStationInput("toStn");

$("swapStn").addEventListener("click", () => {
  const a = $("fromStn").value;
  $("fromStn").value = $("toStn").value;
  $("toStn").value = a;
  updateRouteFare();
});

$("betweenForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const from = $("fromStn").value.trim().toUpperCase();
  const to = $("toStn").value.trim().toUpperCase();
  $("betweenMeta").textContent = "Searching direct trains…";
  $("betweenList").innerHTML = "";
  try {
    const { data } = await api(`/api/between?from=${enc(from)}&to=${enc(to)}`);
    betweenData = data;
    renderRouteFare(data.fare);
    fillTypeFilter(data.trains);
    renderBetween();
    drawBetween(data);
    loadStats();
  } catch (err) {
    betweenData = null;
    $("betweenMeta").innerHTML = `<span class="delay-text">${esc(err.message)}</span>`;
  }
});

function fillTypeFilter(trains) {
  const sel = $("fType");
  const prev = sel.value;
  const types = [...new Set(trains.map((t) => t.type).filter(Boolean))].sort();
  sel.innerHTML = `<option value="">All types</option>` + types.map((t) => `<option>${esc(t)}</option>`).join("");
  if (types.includes(prev)) sel.value = prev;
}

["fType", "fDay", "fSort", "next12Only"].forEach((id) => $(id).addEventListener("change", renderBetween));

function renderBetween() {
  if (!betweenData) return;
  const type = $("fType").value;
  const day = $("fDay").value;
  const sort = $("fSort").value;

  const next12Only = $("next12Only").checked;
  const source = next12Only ? (betweenData.next12Hours || []) : betweenData.trains;
  let list = source.filter(
    (t) => (!type || t.type === type) && (!day || (t.runsOn || []).includes(day))
  );
  if (sort === "dep") {
    list.sort((a, b) =>
      (a.departureInMinutes ?? toMinutes(a.departure)) -
      (b.departureInMinutes ?? toMinutes(b.departure))
    );
  }
  if (sort === "dur") list.sort((a, b) => toMinutes(a.duration) - toMinutes(b.duration));
  if (sort === "num") list.sort((a, b) => Number(a.number) - Number(b.number));

  const windowText = next12Only && betweenData.next12Window
    ? ` · Next 12h: ${betweenData.next12Window.start}–${betweenData.next12Window.end}`
    : "";
  $("betweenMeta").textContent = `Showing ${list.length} of ${betweenData.count} trains (${betweenData.from} → ${betweenData.to})${windowText}`;

  const nextTrainNumber = (betweenData.next12Hours || [])[0]?.number;
  $("betweenList").innerHTML =
    list
      .map((t, index) => {
        const isNextTrain = t.number === nextTrainNumber;
        return `
      <div class="item-card clickable ${isNextTrain ? "next-train" : ""}" data-num="${esc(t.number)}" style="--card-index:${index}">
        <div class="item-head">
          <div class="item-title"><span class="train-code">${esc(t.number)}</span>${esc(t.name)}</div>
          <div class="item-actions">
            ${isNextTrain ? '<span class="next-train-badge"><span></span>Next train</span>' : ""}
            <span class="track-link">Track →</span>
          </div>
        </div>
        <div class="item-meta">${esc(t.from.code)} ${esc(t.departure)} → ${esc(t.to.code)} ${esc(t.arrival)} · ${esc(t.duration)} hrs</div>
        <div class="days-row">
          <span class="day-chip type">${esc(t.type)}</span>
          ${(t.runsOn || []).map((d) => `<span class="day-chip">${esc(d)}</span>`).join("")}
        </div>
      </div>`;
      })
      .join("") || `<p class="meta-line">No trains match the selected filters.</p>`;

  document.querySelectorAll("#betweenList .item-card").forEach((el) =>
    el.addEventListener("click", () => trackTrain(el.dataset.num))
  );
}

function drawBetween(d) {
  clearInterval(refreshTimer);
  refreshTimer = null;
  onMapReady(() => {
    const f = d.fromGeo;
    const t = d.toGeo;
    lastTrainNumber = null;
    removeTrainMarker();
    map.getSource("route").setData(fc([]));
    map.getSource("route-passed").setData(fc([]));
    map.getSource("route-upcoming").setData(fc([]));
    map.getSource("between").setData(
      fc(f && t ? [lineFeat([[f.lng, f.lat], [t.lng, t.lat]])] : [])
    );
    const pts = [];
    if (f) pts.push(ptFeat([f.lng, f.lat], { name: f.code, passed: false }));
    if (t) pts.push(ptFeat([t.lng, t.lat], { name: t.code, passed: false }));
    map.getSource("stops").setData(fc(pts));
    if (f && t) fitTo([[f.lng, f.lat], [t.lng, t.lat]]);
  });
}

/* ---------------- HISTORY tab ---------------- */
async function loadHistory() {
  try {
    const { items } = await api("/api/history?limit=50");
    $("historyList").innerHTML =
      items
        .map(
          (h) => `
        <div class="item-card clickable" data-kind="${esc(h.kind)}" data-q="${esc(h.query)}" data-from="${esc(h.meta?.from || "")}" data-to="${esc(h.meta?.to || "")}">
          <div class="item-head">
            <div class="item-title">${esc(h.title)}</div>
            <span class="day-chip">${esc(h.kind)}</span>
          </div>
          <div class="item-meta">${esc(new Date(h.created_at).toLocaleString())}</div>
        </div>`
        )
        .join("") || `<p class="meta-line">No searches recorded yet.</p>`;

    document.querySelectorAll("#historyList .item-card").forEach((el) =>
      el.addEventListener("click", () => {
        if (el.dataset.kind === "live") {
          trackTrain(el.dataset.q);
        } else if (el.dataset.from && el.dataset.to) {
          setTab("between");
          $("fromStn").value = el.dataset.from;
          $("toStn").value = el.dataset.to;
          $("betweenForm").requestSubmit();
        }
      })
    );
  } catch (err) {
    $("historyList").innerHTML = `<p class="delay-text">${esc(err.message)}</p>`;
  }
}

$("clearHistory").addEventListener("click", async () => {
  await fetch("/api/history", { method: "DELETE" });
  loadHistory();
});

/* ---------------- MONITOR + LIVE STATS (SSE) ---------------- */
function applyStats(s) {
  $("statUsers").textContent = s.activeUsers;
  $("statSearches").textContent = s.totalSearches;
  $("statWorker").textContent = `Worker ${s.workerStatus} (#${s.workerTicks})`;

  $("kpiUsers").textContent = s.activeUsers;
  $("kpiSearches").textContent = s.totalSearches;
  $("kpiTicks").textContent = s.workerTicks;
  $("kpiStatus").textContent = s.workerStatus === "running" ? "Online" : s.workerStatus;

  $("hotTrains").innerHTML =
    (s.topTrains || [])
      .map(
        (t) => `
      <div class="item-card clickable" data-num="${esc(t.number)}">
        <div class="item-head">
          <div class="item-title"><span class="train-code">${esc(t.number)}</span>${esc(t.title)}</div>
          <span class="day-chip">${t.count}×</span>
        </div>
      </div>`
      )
      .join("") || `<p class="meta-line">No trending trains yet.</p>`;

  document.querySelectorAll("#hotTrains .item-card").forEach((el) =>
    el.addEventListener("click", () => trackTrain(el.dataset.num))
  );

  $("activityList").innerHTML =
    (s.recentActivity || [])
      .map(
        (a) => `
      <div class="item-card">
        <div class="item-head">
          <div class="item-title">${esc(a.title)}</div>
          <span class="day-chip">${esc(a.kind)}</span>
        </div>
        <div class="item-meta">${esc(new Date(a.at).toLocaleTimeString())}</div>
      </div>`
      )
      .join("") || `<p class="meta-line">No recent activity.</p>`;
}

async function loadStats() {
  try {
    const { data } = await api("/api/stats");
    applyStats(data);
  } catch {
    /* ignore */
  }
}

function connectStream() {
  const es = new EventSource("/api/stream");
  es.addEventListener("stats", (e) => applyStats(JSON.parse(e.data)));
  es.onerror = () => {
    $("statWorker").textContent = "Reconnecting…";
  };
}

/* ---------------- Sidebar & Map HUD Controls ---------------- */
function setTab(name) {
  activeTab = name;
  $("shell").classList.remove("collapsed");
  document.querySelectorAll(".rail-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  document.querySelectorAll(".pane").forEach((p) => p.classList.toggle("active", p.id === `tab-${name}`));
  const meta = PANEL_META[name] || PANEL_META.live;
  $("panelTitle").textContent = meta.title;
  $("panelSub").textContent = meta.sub;
  if (name === "live" && currentTrain) scheduleRefresh();
  if (name === "history") loadHistory();
  if (name === "activity") loadStats();
  setTimeout(() => map?.resize(), 50);
}

document.querySelectorAll(".rail-btn").forEach((btn) =>
  btn.addEventListener("click", () => setTab(btn.dataset.tab))
);

$("toggleSidebar").addEventListener("click", () => {
  $("shell").classList.toggle("collapsed");
  setTimeout(() => map?.resize(), 50);
});

$("btnRefresh").addEventListener("click", async () => {
  if (!currentTrain) return;
  const btn = $("btnRefresh");
  btn.disabled = true;
  btn.textContent = "Refreshing…";
  await trackQuiet(currentTrain, { fresh: true });
  btn.disabled = false;
  btn.textContent = "Refresh Live";
});

$("btnFocusTrain").addEventListener("click", () => {
  if (!map || !currentTrainCoord) return;
  map.flyTo({
    center: currentTrainCoord,
    zoom: Math.max(map.getZoom(), 8.5),
    pitch: is3D ? 48 : 0,
    duration: 900,
  });
});

$("btnPitch").addEventListener("click", () => {
  is3D = !is3D;
  $("btnPitch").textContent = is3D ? "3D View" : "2D View";
  map?.easeTo({ pitch: is3D ? 42 : 0, duration: 500 });
});

$("btnFit").addEventListener("click", () => {
  if (lastCoords.length) fitTo(lastCoords);
});

/* ---------------- boot ---------------- */
initMap();
connectStream();
loadStats();
trackTrain("40509");
