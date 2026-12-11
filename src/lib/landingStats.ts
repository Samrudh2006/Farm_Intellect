import { cropsData, cropsDataMetadata } from "@/data/cropsData";
import { mandiPrices, mandiPricesMetadata } from "@/data/mandiPrices";
import { cropDiseases, cropDiseasesMetadata } from "@/data/cropDiseases";
import type { DatasetMetadata } from "@/data/datasetMetadata";

/**
 * The landing page shows counts, and a count is only honest when the app can
 * produce it. These come from the stored reference datasets, each carrying the
 * source and recording date from its own metadata, so the page never shows a
 * user figure the app cannot query (it cannot: profiles are readable only by
 * their owner, an admin, or a merchant under RLS).
 */
export type LandingStatId = "crops" | "mandi" | "diseases";

export interface LandingStat {
  id: LandingStatId;
  value: number;
  labelKey: string;
  /** Source name and recording date kept apart so the page can translate the
   *  words around them; the dataset names themselves are proper nouns. */
  source: string;
  recorded: string | null;
  note: string;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export const recordedOn = (iso: string): string | null => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
};

export const describeDataset = (metadata: DatasetMetadata): string => {
  const when = recordedOn(metadata.lastUpdated);
  return when ? `${metadata.source}, recorded ${when}` : metadata.source;
};

export const getLandingStats = (): LandingStat[] => [
  {
    id: "crops",
    value: cropsData.length,
    labelKey: "landing.stats.crops",
    source: cropsDataMetadata.source,
    recorded: recordedOn(cropsDataMetadata.lastUpdated),
    note: describeDataset(cropsDataMetadata),
  },
  {
    id: "mandi",
    value: mandiPrices.length,
    labelKey: "landing.stats.mandi",
    source: mandiPricesMetadata.source,
    recorded: recordedOn(mandiPricesMetadata.lastUpdated),
    note: describeDataset(mandiPricesMetadata),
  },
  {
    id: "diseases",
    value: cropDiseases.length,
    labelKey: "landing.stats.diseases",
    source: cropDiseasesMetadata.source,
    recorded: recordedOn(cropDiseasesMetadata.lastUpdated),
    note: describeDataset(cropDiseasesMetadata),
  },
];
