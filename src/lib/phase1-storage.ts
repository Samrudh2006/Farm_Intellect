export interface StoredCropReminder {
  id: string;
  date: string;
  task: string;
  priority: "low" | "medium" | "high";
  completed: boolean;
}

export interface StoredCropEntry {
  id: string;
  cropType: string;
  fieldName: string;
  plantingDate: string;
  harvestDate?: string;
  stage: string;
  notes: string;
  targetYield: string;
  irrigationPlan: string;
  reminders: StoredCropReminder[];
}

export interface StoredCalendarReminder {
  id: string;
  date: string;
  task: string;
  priority: "low" | "medium" | "high";
  completed: boolean;
}

export interface StoredCalendarEntry {
  id: string;
  cropType: string;
  plantingDate: string;
  harvestDate?: string;
  stage: string;
  notes: string;
  reminders: StoredCalendarReminder[];
}

export interface FieldHistoryEntry {
  id: string;
  fieldId: number;
  date: string;
  type: "observation" | "irrigation" | "fertilizer" | "weather" | "harvest" | "soil";
  title: string;
  detail: string;
  health: number;
  source: string;
}

export interface SchemeWizardProfile {
  state: string;
  farmerType: "marginal" | "small" | "large" | "fpo" | "tenant";
  landHolding: number;
  cropFocus: string;
  irrigationNeed: "low" | "medium" | "high";
  interestedIn: "income" | "insurance" | "credit" | "equipment" | "training";
  hasDocuments: boolean;
  gender: "male" | "female" | "other";
}

export interface SchemeWizardState {
  profile: SchemeWizardProfile | null;
  matchedSchemeIds: string[];
  lastUpdated?: string;
}

export interface GeoPreference {
  state: string;
  district: string;
  village: string;
  preferredMarket: string;
  primaryCrop: string;
  languageCode: string;
}

export interface ExpertBooking {
  id: string;
  expertName: string;
  expertise: string;
  slot: string;
  mode: "chat" | "call" | "video" | "field_visit";
  issue: string;
  status: "requested" | "confirmed" | "completed";
  notes?: string;
}

import { getSecureItem, setSecureItem } from "./secure-storage";

const CROP_PLANS_KEY = "phase1-crop-plans";
const FIELD_HISTORY_KEY = "phase1-field-history";
const CALENDAR_ENTRIES_KEY = "phase1-calendar-entries";
const SCHEME_WIZARD_KEY = "phase1-scheme-wizard";
const GEO_PREFERENCE_KEY = "phase1-geo-preference";
const EXPERT_BOOKINGS_KEY = "phase1-expert-bookings";
const DISMISSED_ALERTS_KEY = "phase1-dismissed-alerts";
export const PHASE1_STORAGE_EVENT = "phase1-storage-updated";

const readFromStorage = <T,>(key: string, fallback: T): T => {
  return getSecureItem<T>(key, fallback);
};

// useSyncExternalStore compares snapshots by reference, so a getter that parses
// the stored JSON on every call returns a new array each time and React reports
// "Maximum update depth exceeded" (error #185) instead of rendering. These
// getters hand back the same object until the stored value actually changes.
const snapshotCache = new Map<string, { raw: string; value: unknown }>();
const readStable = <T,>(key: string, fallback: T): T => {
  const fresh = getSecureItem<T>(key, fallback);
  const raw = JSON.stringify(fresh);
  const cached = snapshotCache.get(key);
  if (cached && cached.raw === raw) return cached.value as T;
  snapshotCache.set(key, { raw, value: fresh });
  return fresh;
};

let cachedSummary: any = null;

const writeToStorage = <T,>(key: string, value: T) => {
  setSecureItem(key, value);
  cachedSummary = null;
  window.dispatchEvent(new Event(PHASE1_STORAGE_EVENT));
};


export const getCropPlans = () => readStable<StoredCropEntry[]>(CROP_PLANS_KEY, []);

export const saveCropPlans = (plans: StoredCropEntry[]) => {
  writeToStorage(CROP_PLANS_KEY, plans);
};

export interface StoredPoll {
  id: string;
  title: string;
  description: string;
  category: "crop_selection" | "pricing" | "technique" | "market_trend";
  options: { id: string; text: string }[];
  endDate: string | null;
  createdAt: string;
  voteOptionId: string | null;
}

const POLLS_KEY = "phase1-polls";

export const getPolls = () => readFromStorage<StoredPoll[]>(POLLS_KEY, []);

export const savePolls = (polls: StoredPoll[]) => {
  writeToStorage(POLLS_KEY, polls);
};

export const getCalendarEntries = () => readStable<StoredCalendarEntry[]>(CALENDAR_ENTRIES_KEY, []);

export const saveCalendarEntries = (entries: StoredCalendarEntry[]) => {
  writeToStorage(CALENDAR_ENTRIES_KEY, entries);
};

export const getFieldHistoryEntries = () => readStable<FieldHistoryEntry[]>(FIELD_HISTORY_KEY, []);

export const saveFieldHistoryEntries = (entries: FieldHistoryEntry[]) => {
  writeToStorage(FIELD_HISTORY_KEY, entries);
};

export const appendFieldHistoryEntry = (entry: FieldHistoryEntry) => {
  const currentEntries = getFieldHistoryEntries();
  saveFieldHistoryEntries([entry, ...currentEntries]);
};

export const getSchemeWizardState = () =>
  readFromStorage<SchemeWizardState>(SCHEME_WIZARD_KEY, {
    profile: null,
    matchedSchemeIds: [],
  });

export const saveSchemeWizardState = (state: SchemeWizardState) => {
  writeToStorage(SCHEME_WIZARD_KEY, state);
};

export const getGeoPreference = () =>
  readFromStorage<GeoPreference>(GEO_PREFERENCE_KEY, {
    state: "",
    district: "",
    village: "",
    preferredMarket: "",
    primaryCrop: "",
    languageCode: "en",
  });

export const saveGeoPreference = (preference: GeoPreference) => {
  writeToStorage(GEO_PREFERENCE_KEY, preference);
};

export const getExpertBookings = () => readFromStorage<ExpertBooking[]>(EXPERT_BOOKINGS_KEY, []);

export const saveExpertBookings = (bookings: ExpertBooking[]) => {
  writeToStorage(EXPERT_BOOKINGS_KEY, bookings);
};

export const appendExpertBooking = (booking: ExpertBooking) => {
  saveExpertBookings([booking, ...getExpertBookings()]);
};

export interface StoredForumPost {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  createdAt: string;
  likes: number;
  views: number;
}

export interface StoredForumComment {
  id: string;
  postId: string;
  content: string;
  createdAt: string;
}

const FORUM_KEY = "phase1-forum-posts";
const FORUM_COMMENTS_KEY = "phase1-forum-comments";
const FORUM_LIKES_KEY = "phase1-forum-liked-posts";

export const getForumPosts = () => readFromStorage<StoredForumPost[]>(FORUM_KEY, []);

export const saveForumPosts = (posts: StoredForumPost[]) => {
  writeToStorage(FORUM_KEY, posts);
};

export const getForumComments = (postId?: string) => {
  const comments = readFromStorage<StoredForumComment[]>(FORUM_COMMENTS_KEY, []);
  return postId ? comments.filter((comment) => comment.postId === postId) : comments;
};

export const appendForumComment = (comment: StoredForumComment) => {
  writeToStorage(FORUM_COMMENTS_KEY, [...getForumComments(), comment]);
};

export const getLikedForumPostIds = () => readFromStorage<string[]>(FORUM_LIKES_KEY, []);

/** Adds or removes the reader's like on a stored post, and keeps the post's like count in step. */
export const toggleForumPostLike = (postId: string) => {
  const liked = getLikedForumPostIds();
  const alreadyLiked = liked.includes(postId);
  const posts = getForumPosts();
  const target = posts.find((post) => post.id === postId);
  if (!target) return posts;

  const updated = posts.map((post) =>
    post.id === postId
      ? { ...post, likes: Math.max(0, post.likes + (alreadyLiked ? -1 : 1)) }
      : post
  );
  writeToStorage(FORUM_KEY, updated);
  writeToStorage(
    FORUM_LIKES_KEY,
    alreadyLiked ? liked.filter((id) => id !== postId) : [...liked, postId]
  );
  return updated;
};

export const getDismissedAlertIds = () => readFromStorage<string[]>(DISMISSED_ALERTS_KEY, []);

export const dismissAlert = (alertId: string) => {
  const current = getDismissedAlertIds();
  if (!current.includes(alertId)) {
    writeToStorage(DISMISSED_ALERTS_KEY, [...current, alertId]);
  }
};

export const restoreDismissedAlerts = () => {
  writeToStorage(DISMISSED_ALERTS_KEY, []);
};

export const getPhase1Summary = () => {
  if (cachedSummary) return cachedSummary;

  const plans = getCropPlans();
  const fieldEvents = getFieldHistoryEntries();
  const schemeState = getSchemeWizardState();
  const expertBookings = getExpertBookings();

  cachedSummary = {
    cropPlans: plans.length,
    openTasks: plans.flatMap((plan) => plan.reminders).filter((reminder) => !reminder.completed).length,
    fieldEvents: fieldEvents.length,
    schemeMatches: schemeState.matchedSchemeIds.length,
    lastWizardRun: schemeState.lastUpdated,
    expertBookings: expertBookings.length,
  };
  return cachedSummary;
};
