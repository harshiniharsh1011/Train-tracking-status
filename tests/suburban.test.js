import assert from "node:assert/strict";
import test from "node:test";
import { getTrainByNumber, getTrainsBetween } from "../services/erail.js";
import { searchStations } from "../services/stations.js";
import {
  CHENNAI_SUBURBAN_ROUTES,
  normalizeChennaiSuburbanType,
} from "../services/suburban.js";
import { getSuburbanJourneyFare } from "../services/fare.js";
import { getNext12HoursTrains } from "../services/erail.js";

function trainChunk(number, fromCode, toCode, rawType) {
  const fields = Array(40).fill("");
  fields[0] = number;
  fields[1] = "EMU LOCAL";
  fields[2] = "Origin";
  fields[3] = fromCode;
  fields[4] = "Destination";
  fields[5] = toCode;
  fields[10] = "06.00";
  fields[11] = "07.00";
  fields[12] = "01.00";
  fields[13] = "1111111";
  fields[32] = rawType;
  return `^${fields.join("~")}`;
}

test("Chennai suburban routes include the requested EMU and MRTS corridors", () => {
  assert.deepEqual(
    CHENNAI_SUBURBAN_ROUTES.map(({ from, to }) => `${from}-${to}`),
    ["MSB-CGL", "MAS-AJJ", "MAS-TRT", "MS-AJJ", "MS-TRT", "MSB-VLCY"]
  );
  assert.equal(normalizeChennaiSuburbanType("SUBURBAN", "MSB", "VLCY"), "Suburban");
  assert.equal(normalizeChennaiSuburbanType("SUBURBAN", "TRT", "MASS"), "Suburban");
  assert.equal(normalizeChennaiSuburbanType("SUBURBAN", "AVD", "VLCY"), "Suburban");
});

test("train lookup rejects national trains", async (t) => {
  const originalFetch = globalThis.fetch;
  const responses = new Map([
    ["99001", trainChunk("99001", "MSB", "CGL", "SUBURBAN")],
    ["99002", trainChunk("99002", "CSMT", "TNA", "SUBURBAN")],
  ]);
  globalThis.fetch = async (url) => {
    const number = new URL(url).searchParams.get("TrainNo");
    return { ok: true, text: async () => responses.get(number) };
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  assert.equal((await getTrainByNumber("99001")).type, "Suburban");
  await assert.rejects(getTrainByNumber("99002"), { code: "NOT_FOUND" });
});

test("route search returns only suburban trains and rejects unsupported corridors", async (t) => {
  const originalFetch = globalThis.fetch;
  const suburban = trainChunk("99003", "AVD", "VLCY", "SUBURBAN");
  const national = trainChunk("99004", "MAS", "VLCY", "MAIL_EXPRESS");
  globalThis.fetch = async () => ({
    ok: true,
    text: async () => `${suburban}${national}`,
  });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const result = await getTrainsBetween("MAS", "VLCY");
  assert.equal(result.count, 1);
  assert.equal(result.trains[0].number, "99003");
  assert.equal(result.trains[0].type, "Suburban");
  assert.equal(result.fare.currency, "INR");
  assert.ok(result.fare.adultSingleJourney.secondClass >= 5);
  await assert.rejects(getTrainsBetween("NDLS", "HWH"), { code: "INVALID_ROUTE" });
});

test("station autocomplete is limited to the Chennai suburban service area", () => {
  assert.ok(searchStations("MSB").some((station) => station.code === "MSB"));
  assert.ok(searchStations("Avadi").some((station) => station.code === "AVD"));
  assert.deepEqual(searchStations("New Delhi"), []);
});

test("fare is calculated from the selected journey stations", () => {
  const nearby = getSuburbanJourneyFare("MSB", "VLCY");
  const longDistance = getSuburbanJourneyFare("MSB", "CGL");

  assert.equal(nearby.from, "MSB");
  assert.equal(nearby.to, "VLCY");
  assert.ok(nearby.distanceKm > 0);
  assert.ok(nearby.adultSingleJourney.secondClass >= 5);
  assert.ok(longDistance.distanceKm > nearby.distanceKm);
  assert.ok(longDistance.adultSingleJourney.secondClass >= nearby.adultSingleJourney.secondClass);
  assert.equal(longDistance.currency, "INR");
  assert.throws(() => getSuburbanJourneyFare("NDLS", "HWH"), { code: "INVALID_ROUTE" });
});

test("route schedules are filtered to the next 12 hours", () => {
  const now = new Date("2026-12-16T10:30:00+05:30");
  const result = getNext12HoursTrains([
    { number: "100", departure: "10:45", runsOn: ["Wed"] },
    { number: "101", departure: "22:30", runsOn: ["Wed"] },
    { number: "102", departure: "23:30", runsOn: ["Wed"] },
    { number: "103", departure: "09:00", runsOn: ["Wed"] },
  ], now);

  assert.deepEqual(result.trains.map((train) => train.number), ["100", "101"]);
  assert.equal(result.window.hours, 12);
  assert.equal(result.window.timezone, "Asia/Kolkata");
});

test("upcoming schedule window excludes departures already reached and handles midnight run days", () => {
  const now = new Date("2026-12-16T23:59:30+05:30");
  const result = getNext12HoursTrains([
    { number: "201", departure: "23:59", runsOn: ["Wed"] },
    { number: "202", departure: "00:10", runsOn: ["Thu"] },
    { number: "203", departure: "11:59", runsOn: ["Thu"] },
    { number: "204", departure: "12:00", runsOn: ["Thu"] },
  ], now);

  assert.deepEqual(result.trains.map((train) => train.number), ["202", "203"]);
  assert.ok(result.trains[0].departureInMinutes > 10);
  assert.ok(result.trains[0].departureInMinutes < 11);
});
