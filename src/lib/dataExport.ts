/**
 * Backup of the records this browser holds for the farmer. Nothing here is
 * fetched from a server: it is the same data the planner, polls and forum read,
 * packaged so the farmer can keep a copy.
 */

import {
  getCropPlans,
  getExpertBookings,
  getFieldHistoryEntries,
  getForumComments,
  getForumPosts,
  getGeoPreference,
  getPolls,
} from "@/lib/phase1-storage";

export interface BackupFile {
  exportedAt: string;
  app: "farm-intellect";
  scope: "full" | "records";
  records: Record<string, unknown>;
}

const LAST_EXPORT_KEY = "phase1-last-export";

export function buildBackup(scope: BackupFile["scope"], now = new Date()): BackupFile {
  const records: Record<string, unknown> = {
    cropPlans: getCropPlans(),
    polls: getPolls(),
    forumPosts: getForumPosts(),
    forumComments: getForumComments(),
    fieldHistory: getFieldHistoryEntries(),
  };

  if (scope === "full") {
    records.expertBookings = getExpertBookings();
    records.geoPreference = getGeoPreference();
  }

  return {
    exportedAt: now.toISOString(),
    app: "farm-intellect",
    scope,
    records,
  };
}

export function backupFilename(scope: BackupFile["scope"], now = new Date()): string {
  const day = now.toISOString().slice(0, 10);
  return `farm-intellect-${scope === "full" ? "backup" : "records"}-${day}.json`;
}

export function readLastExport(): string | null {
  try {
    return window.localStorage.getItem(LAST_EXPORT_KEY);
  } catch {
    return null;
  }
}

export function rememberExport(at: string) {
  try {
    window.localStorage.setItem(LAST_EXPORT_KEY, at);
  } catch {
    // A browser that refuses storage still gets the downloaded file.
  }
}
