import assert from "node:assert/strict";
import test from "node:test";
import { getTrainByNumber, getTrainsBetween } from "../services/erail.js";
import { searchStations } from "../services/stations.js";
import {
  CHENNAI_SUBURBAN_ROUTES,
  normalizeChennaiSuburbanType,
} from "../services/suburban.js";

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
  await assert.rejects(getTrainsBetween("NDLS", "HWH"), { code: "INVALID_ROUTE" });
});

test("station autocomplete is limited to the Chennai suburban service area", () => {
  assert.ok(searchStations("MSB").some((station) => station.code === "MSB"));
  assert.ok(searchStations("Avadi").some((station) => station.code === "AVD"));
  assert.deepEqual(searchStations("New Delhi"), []);
});
