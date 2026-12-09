export const CHENNAI_SUBURBAN_ROUTES = [
  { from: "MSB", to: "CGL", name: "Chennai Beach–Chengalpattu" },
  { from: "MAS", to: "AJJ", name: "Chennai Central–Arakkonam" },
  { from: "MAS", to: "TRT", name: "Chennai Central–Tiruttani" },
  { from: "MS", to: "AJJ", name: "Chennai Egmore–Arakkonam" },
  { from: "MS", to: "TRT", name: "Chennai Egmore–Tiruttani" },
  { from: "MSB", to: "VLCY", name: "Chennai Beach–Velachery (MRTS)" },
];

const ROUTE_VARIANTS = [
  ["MSB", "TBM"],
  ["MSB", "CJ"],
  ["MSB", "AJJ"],
  ["MSB", "STMM"],
];
const normalizeCode = (code) => {
  const normalized = String(code || "").trim().toUpperCase();
  return normalized === "MAS" ? "MASS" : normalized;
};
const routeKey = (from, to) => [normalizeCode(from), normalizeCode(to)].sort().join("-");
const supportedRouteKeys = new Set([
  ...CHENNAI_SUBURBAN_ROUTES.map(({ from, to }) => routeKey(from, to)),
  ...ROUTE_VARIANTS.map(([from, to]) => routeKey(from, to)),
]);

export const CHENNAI_SUBURBAN_STATION_CODES = new Set([
  ...CHENNAI_SUBURBAN_ROUTES.flatMap(({ from, to }) => [from, to]),
  ...ROUTE_VARIANTS.flat(),
  "MASS",
]);

export function isChennaiSuburbanRoute(from, to) {
  return supportedRouteKeys.has(routeKey(from, to));
}

export function isSupportedChennaiSuburbanSearch(from, to) {
  return CHENNAI_SUBURBAN_ROUTES.some(
    (route) => routeKey(route.from, route.to) === routeKey(from, to)
  );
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
