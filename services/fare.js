import { findStationCoords } from "./stations.js";
import { isChennaiSuburbanRoute } from "./suburban.js";

const SECOND_CLASS_SLABS = [
  { maxKm: 10, fare: 5 },
  { maxKm: 15, fare: 10 },
  { maxKm: 20, fare: 10 },
  { maxKm: 25, fare: 15 },
  { maxKm: 30, fare: 15 },
  { maxKm: 35, fare: 20 },
  { maxKm: 40, fare: 20 },
  { maxKm: 50, fare: 25 },
  { maxKm: 60, fare: 30 },
  { maxKm: 70, fare: 35 },
  { maxKm: 80, fare: 40 },
  { maxKm: 100, fare: 45 },
];

function haversineDistanceKm(a, b) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const deltaLat = lat2 - lat1;
  const deltaLng = toRadians(b.lng - a.lng);
  const value =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

export function getSuburbanJourneyFare(from, to) {
  const originCode = String(from || "").trim().toUpperCase();
  const destinationCode = String(to || "").trim().toUpperCase();
  if (!originCode || !destinationCode) {
    const err = new Error("Origin and destination stations are required");
    err.code = "INVALID_ROUTE";
    throw err;
  }
  if (!isChennaiSuburbanRoute(originCode, destinationCode)) {
    const err = new Error("Fare is available only for Chennai suburban-area station pairs");
    err.code = "INVALID_ROUTE";
    throw err;
  }

  const origin = findStationCoords(originCode);
  const destination = findStationCoords(destinationCode);
  if (!origin || !destination) {
    const err = new Error("Fare could not be calculated for the selected stations");
    err.code = "INVALID_ROUTE";
    throw err;
  }

  const straightLineKm = haversineDistanceKm(origin, destination);
  // Suburban fares are distance-sloped. The 1.12 factor approximates rail
  // alignment from straight-line coordinates for short Chennai corridors.
  const distanceKm = Math.round(straightLineKm * 1.12);
  const slab = SECOND_CLASS_SLABS.find((item) => distanceKm <= item.maxKm);
  const secondClass = slab ? slab.fare : 45 + Math.ceil((distanceKm - 100) / 10) * 5;
  const firstClass = Math.max(10, Math.ceil((secondClass * 2.5) / 5) * 5);

  return {
    from: originCode,
    to: destinationCode,
    currency: "INR",
    distanceKm,
    classes: [
      { name: "Second Class", code: "2S", price: secondClass },
      { name: "First Class", code: "FC", price: firstClass },
    ],
    adultSingleJourney: {
      secondClass,
      firstClass,
    },
    note: "Fare estimate based on current Chennai suburban distance slabs",
  };
}
