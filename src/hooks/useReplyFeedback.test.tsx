import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useReplyFeedback } from "./useReplyFeedback";

describe("useReplyFeedback", () => {
  beforeEach(() => localStorage.clear());

  it("records a rating on the device and clears it when pressed again", () => {
    const { result } = renderHook(() => useReplyFeedback());

    expect(result.current.ratingFor("Use urea after the first irrigation.")).toBeUndefined();

    act(() => result.current.rateReply("Use urea after the first irrigation.", "up"));
    expect(result.current.ratingFor("Use urea after the first irrigation.")).toBe("up");
    expect(localStorage.getItem("farm-intellect:reply-feedback")).toContain("up");

    act(() => result.current.rateReply("Use urea after the first irrigation.", "up"));
    expect(result.current.ratingFor("Use urea after the first irrigation.")).toBeUndefined();
    expect(localStorage.getItem("farm-intellect:reply-feedback")).toBe("{}");
  });

  it("switches a rating instead of holding both", () => {
    const { result } = renderHook(() => useReplyFeedback());

    act(() => result.current.rateReply("Sow wheat in November.", "up"));
    act(() => result.current.rateReply("Sow wheat in November.", "down"));

    expect(result.current.ratingFor("Sow wheat in November.")).toBe("down");
  });
});
