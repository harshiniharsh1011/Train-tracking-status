export const CHENNAI_SUBURBAN_ROUTES = [
  { from: "MSB", to: "CGL", name: "Chennai Beach–Chengalpattu" },
  { from: "MAS", to: "AJJ", name: "Chennai Central–Arakkonam" },
  { from: "MAS", to: "TRT", name: "Chennai Central–Tiruttani" },
  { from: "MS", to: "AJJ", name: "Chennai Egmore–Arakkonam" },
  { from: "MS", to: "TRT", name: "Chennai Egmore–Tiruttani" },
  { from: "MSB", to: "VLCY", name: "Chennai Beach–Velachery (MRTS)" },
];

const CHENNAI_LOCAL_STATION_CODES = [
  "MSB",
  "CGL",
  "MAS",
  "MASS",
  "MS",
  "AJJ",
  "TRT",
  "VLCY",
  "TBM",
  "CJ",
  "STMM",
  "AVD",
  "TMLP",
];
const normalizeCode = (code) => {
  const normalized = String(code || "").trim().toUpperCase();
  return normalized === "MAS" ? "MASS" : normalized;
};

export const CHENNAI_SUBURBAN_STATION_CODES = new Set(CHENNAI_LOCAL_STATION_CODES);

export function isChennaiSuburbanRoute(from, to) {
  const a = normalizeCode(from);
  const b = normalizeCode(to);
  return a !== b && CHENNAI_SUBURBAN_STATION_CODES.has(a) && CHENNAI_SUBURBAN_STATION_CODES.has(b);
}

export function isSupportedChennaiSuburbanSearch(from, to) {
  return isChennaiSuburbanRoute(from, to);
}

export function normalizeChennaiSuburbanType(rawType, from, to) {
  if (
    String(rawType || "").trim().toUpperCase() === "SUBURBAN" &&
    isChennaiSuburbanRoute(from, to)
  ) {
    return "Suburban";
  }
  return null;
}
