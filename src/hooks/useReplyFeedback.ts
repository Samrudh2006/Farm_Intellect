import { useCallback, useState } from "react";

export type ReplyRating = "up" | "down";

// Ratings stay on this device. Nothing is sent anywhere: the farmer_feedback
// table is a bug/complaint intake whose insert trigger runs an AI classification
// and can open a GitHub issue, which a thumbs-up is not consent to.
const REPLY_FEEDBACK_KEY = "farm-intellect:reply-feedback";

// Message ids are timestamps and change between renders, so a rating is keyed by
// the reply text itself.
const replyKey = (content: string): string => {
  let hash = 5381;
  for (let i = 0; i < content.length; i++) hash = ((hash << 5) + hash + content.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(36) + ":" + content.length;
};

const readReplyFeedback = (): Record<string, ReplyRating> => {
  try {
    const parsed = JSON.parse(localStorage.getItem(REPLY_FEEDBACK_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const writeReplyFeedback = (value: Record<string, ReplyRating>) => {
  try {
    localStorage.setItem(REPLY_FEEDBACK_KEY, JSON.stringify(value));
  } catch {
    // Private mode or a full quota: keep the rating in memory for this session.
  }
};

/** Local-only helpful / not-helpful state for an assistant reply. */
export const useReplyFeedback = () => {
  const [ratings, setRatings] = useState<Record<string, ReplyRating>>(() => readReplyFeedback());

  const rateReply = useCallback((content: string, rating: ReplyRating) => {
    setRatings((prev) => {
      const key = replyKey(content);
      const next = { ...prev };
      if (next[key] === rating) delete next[key];
      else next[key] = rating;
      writeReplyFeedback(next);
      return next;
    });
  }, []);

  const ratingFor = useCallback((content: string) => ratings[replyKey(content)], [ratings]);

  return { ratingFor, rateReply };
};
