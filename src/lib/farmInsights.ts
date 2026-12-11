/**
 * Turns the crops a farmer actually recorded into the few things worth putting
 * on the dashboard. Every insight below is derived from a stored field; when the
 * records hold nothing to act on, this returns an empty list and the widget says
 * so instead of showing something invented.
 */

import { daysToHarvest, formatStoredDate, type CropPlanRow } from "@/lib/cropPlan";

export type InsightKind = "alert" | "opportunity" | "recommendation";
export type InsightPriority = "high" | "medium" | "low";

export interface FarmInsight {
  id: string;
  kind: InsightKind;
  category: string;
  title: string;
  description: string;
  priority: InsightPriority;
}

const HARVEST_WINDOW_DAYS = 14;

const PRIORITY_RANK: Record<InsightPriority, number> = { high: 0, medium: 1, low: 2 };

/** Kharif June-October, Rabi November-March, Zaid April-June. */
export function currentSeason(today = new Date()): "Kharif" | "Rabi" | "Zaid" {
  const month = today.getMonth(); // 0 = January
  if (month >= 10 || month <= 2) return "Rabi";
  if (month >= 3 && month <= 5) return "Zaid";
  return "Kharif";
}

function daysSince(dateValue: string, today: Date): number | null {
  const date = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((start.getTime() - date.getTime()) / 86_400_000);
}

function dateLabel(value: string): string {
  return formatStoredDate(value) ?? value;
}

export function buildFarmInsights(crops: CropPlanRow[], today = new Date()): FarmInsight[] {
  const insights: FarmInsight[] = [];

  for (const crop of crops) {
    const harvestIn = daysToHarvest(crop.expected_harvest, today);
    const sinceHarvest = crop.expected_harvest ? daysSince(crop.expected_harvest, today) : null;

    if (sinceHarvest !== null && sinceHarvest > 0) {
      insights.push({
        id: `harvest-passed-${crop.id}`,
        kind: "recommendation",
        category: "Crop record",
        title: `${crop.crop_name} is ${sinceHarvest} day${sinceHarvest === 1 ? "" : "s"} past its expected harvest`,
        description: `The record still shows ${dateLabel(crop.expected_harvest!)}. Update the crop with what actually happened so the record stays true.`,
        priority: "medium",
      });
    } else if (harvestIn !== null && harvestIn <= HARVEST_WINDOW_DAYS) {
      insights.push({
        id: `harvest-soon-${crop.id}`,
        kind: "alert",
        category: "Harvest window",
        title: `${crop.crop_name} harvest window is ${harvestIn === 0 ? "today" : `in ${harvestIn} day${harvestIn === 1 ? "" : "s"}`}`,
        description: `Expected harvest is ${dateLabel(crop.expected_harvest!)}.`,
        priority: "high",
      });
    }

    if (!crop.sowing_date) {
      insights.push({
        id: `no-sowing-${crop.id}`,
        kind: "recommendation",
        category: "Crop record",
        title: `${crop.crop_name} has no sowing date`,
        description:
          "Without a sowing date the season timing and the harvest window cannot be checked. Add it on the Crops page.",
        priority: "low",
      });
    }
  }

  if (crops.length > 0) {
    const season = currentSeason(today);
    const hasThisSeason = crops.some(
      (crop) => (crop.season ?? "").trim().toLowerCase() === season.toLowerCase(),
    );
    if (!hasThisSeason) {
      insights.push({
        id: `no-${season.toLowerCase()}-crop`,
        kind: "opportunity",
        category: "Season",
        title: `No ${season} crop recorded`,
        description: `It is ${season} season and none of your recorded crops is marked ${season}. Add one if you are planning a ${season} crop.`,
        priority: "low",
      });
    }
  }

  return insights
    .map((insight, index) => ({ insight, index }))
    .sort((a, b) => {
      const byPriority = PRIORITY_RANK[a.insight.priority] - PRIORITY_RANK[b.insight.priority];
      return byPriority !== 0 ? byPriority : a.index - b.index;
    })
    .map(({ insight }) => insight)
    .slice(0, 5);
}
