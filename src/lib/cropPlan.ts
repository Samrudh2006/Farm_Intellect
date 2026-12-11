/**
 * Small helpers for turning a crop_plans row into something a card can show.
 * The table stores a date and an acreage; it does not store a health score or
 * a growth stage, so nothing here invents one.
 */

export interface CropPlanRow {
  id: string;
  crop_name: string;
  season: string;
  sowing_date: string | null;
  expected_harvest: string | null;
  area_acres: number | string | null;
  status: string | null;
  notes: string | null;
}

/** Whole days from today until the harvest date, or null when unknown or past. */
export function daysToHarvest(expectedHarvest: string | null | undefined, today = new Date()): number | null {
  if (!expectedHarvest) return null;
  const target = new Date(`${expectedHarvest}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.round((target.getTime() - start.getTime()) / 86_400_000);
  return days >= 0 ? days : null;
}

/** "12.5 acres" for a real acreage, "area not set" when the row has none. */
export function formatArea(area: number | string | null | undefined): string {
  if (area === null || area === undefined || area === "") return "Area not set";
  const value = typeof area === "string" ? Number(area) : area;
  if (!Number.isFinite(value) || value <= 0) return "Area not set";
  return `${value % 1 === 0 ? value : value.toFixed(1)} acres`;
}

/** dd/mm/yyyy for a stored date, or null when there is no usable date. */
export function formatStoredDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
