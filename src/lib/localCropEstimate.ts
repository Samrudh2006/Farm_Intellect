/**
 * Yield and price figures computed from the datasets this app already ships,
 * for when the AI service that used to answer is not available.
 *
 * Nothing here is modelled or guessed: a number is either the average of the
 * district records for that crop, the national DES figure for that crop, or the
 * mandi prices on file for that commodity. When the data does not cover what the
 * farmer asked for, the answer is "no data", not an estimate.
 *
 * Sources: src/data/cropProduction.ts (Data.gov.in, DES, 2023-24) and
 * src/data/mandiPrices.ts (AGMARKNET, eNAM, APMC 2024).
 */
import { districtProductionRecords, nationalCropStats } from "@/data/cropProduction";
import { mandiPrices, priceTrends } from "@/data/mandiPrices";

const norm = (value: string) => value.toLowerCase().replace(/[()]/g, " ").replace(/\s+/g, " ").trim();

/** Match a free-text crop name against a dataset name, allowing "Bajra" for "Bajra (Pearl Millet)". */
const cropMatches = (typed: string, candidate: string) => {
  const a = norm(typed);
  const b = norm(candidate);
  if (!a || !b) return false;
  if (a === b) return true;
  if (b.startsWith(a) || a.startsWith(b)) return true;
  const firstWord = b.split(" ")[0];
  return firstWord === a;
};

export interface YieldEstimate {
  /** Where the number came from: district records or the national figure. */
  basisKind: "district" | "national";
  perHectareKg: number;
  /** null when the farmer did not give a farm size. */
  totalTonnes: number | null;
  records: number;
  year: string;
  /** Plain sentence naming the inputs, so the farmer can check them. */
  basis: string;
}

export function estimateYield(input: {
  crop: string;
  state?: string;
  district?: string;
  hectares?: number | null;
}): YieldEstimate | null {
  const { crop, state, district, hectares } = input;
  const usableHectares = typeof hectares === "number" && Number.isFinite(hectares) && hectares > 0 ? hectares : null;

  const records = districtProductionRecords.filter((entry) => {
    if (!cropMatches(crop, entry.crop)) return false;
    if (state && norm(entry.state) !== norm(state)) return false;
    if (district && norm(entry.district) !== norm(district)) return false;
    return entry.yield > 0;
  });

  if (records.length > 0) {
    const perHectareKg = Math.round(records.reduce((sum, entry) => sum + entry.yield, 0) / records.length);
    const years = [...new Set(records.map((entry) => entry.year))].sort();
    const where = [district, state].filter(Boolean).join(", ") || "the districts on file";
    return {
      basisKind: "district",
      perHectareKg,
      totalTonnes: usableHectares ? Math.round(((perHectareKg * usableHectares) / 1000) * 10) / 10 : null,
      records: records.length,
      year: years.join(", "),
      basis: `Average of ${records.length} district record${records.length === 1 ? "" : "s"} for ${records[0].crop} in ${where} (${years.join(", ")}), from the DES production data in this app${usableHectares ? `, multiplied by ${usableHectares} ha` : ""}.`,
    };
  }

  const national = nationalCropStats.find((entry) => cropMatches(crop, entry.crop));
  if (!national) return null;
  return {
    basisKind: "national",
    perHectareKg: national.yield,
    totalTonnes: usableHectares ? Math.round(((national.yield * usableHectares) / 1000) * 10) / 10 : null,
    records: 1,
    year: national.year,
    basis: `National average for ${national.crop} in ${national.year} (${national.yield} kg/ha), from the DES statistics in this app${usableHectares ? `, multiplied by ${usableHectares} ha` : ""}. No district record matched ${[district, state].filter(Boolean).join(", ") || "this farm"}, so this is the country figure.`,
  };
}

export interface PriceEstimate {
  commodity: string;
  /** Median of the modal prices on file, ₹ per quintal. */
  modalMedian: number;
  min: number;
  max: number;
  msp: number | null;
  markets: number;
  /** The date range the prices are from. */
  dates: string;
  monthlyTrend?: { month: string; avgPrice: number }[];
  basis: string;
}

export function estimatePrice(commodity: string): PriceEstimate | null {
  const entry = mandiPrices.find((item) => cropMatches(commodity, item.commodity));
  if (!entry || entry.marketPrices.length === 0) return null;

  const modals = entry.marketPrices.map((market) => market.modalPrice).filter((price) => price > 0);
  if (modals.length === 0) return null;
  const sorted = [...modals].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const dates = [...new Set(entry.marketPrices.map((market) => market.date))].sort();
  const trend = priceTrends.find((item) => cropMatches(commodity, item.commodity))?.monthlyAvg;

  return {
    commodity: entry.commodity,
    modalMedian: median,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    msp: entry.mspPrice,
    markets: entry.marketPrices.length,
    dates: dates.length === 1 ? dates[0] : `${dates[0]} to ${dates[dates.length - 1]}`,
    monthlyTrend: trend,
    basis: `Modal prices from ${entry.marketPrices.length} mandis for ${entry.commodity} (${dates.length === 1 ? dates[0] : `${dates[0]} to ${dates[dates.length - 1]}`}), from the AGMARKNET data in this app. Median ₹${median}/quintal${entry.mspPrice ? `, MSP ₹${entry.mspPrice}/quintal` : ""}.`,
  };
}
