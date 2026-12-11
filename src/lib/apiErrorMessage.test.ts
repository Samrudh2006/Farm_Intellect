import { describe, it, expect } from "vitest";
import { describeApiFailure } from "./apiErrorMessage";
import { ApiError } from "./api";

describe("describeApiFailure", () => {
  it("blames the server, not the farmer, for 5xx", () => {
    const message = describeApiFailure(new ApiError("Request failed", 500), "Your fields list");
    expect(message).toMatch(/server failed to answer/);
    expect(message).not.toMatch(/sign in again/);
  });

  it("says a 404 is not available on this deployment", () => {
    expect(describeApiFailure(new ApiError("Request failed", 404), "Disease detection")).toMatch(
      /not available on this deployment/,
    );
  });

  it("says the browser could not reach it when there is no status", () => {
    expect(describeApiFailure(new Error("Failed to fetch"), "Your sensor list")).toMatch(
      /could not reach the service/,
    );
    expect(describeApiFailure(undefined, "Your sensor list")).toMatch(/could not reach the service/);
  });

  it("asks for a sign-in on 401 and 403 when the request carried no session", () => {
    expect(describeApiFailure(new ApiError("nope", 401), "The document library")).toMatch(/sign in again/);
    expect(describeApiFailure(new ApiError("nope", 403), "The upload")).toMatch(/sign in again/);
  });

  it("does not ask a signed-in farmer to sign in again", () => {
    for (const status of [401, 403]) {
      const message = describeApiFailure(new ApiError("nope", status, true), "The merchant directory");
      expect(message).toMatch(/could not verify this session on the server/);
      expect(message).toMatch(/still signed in/);
      expect(message).not.toMatch(/sign in again/);
    }
  });

  it("keeps a real validation message", () => {
    expect(describeApiFailure(new ApiError("Image must be under 5MB", 400), "The upload")).toBe(
      "Image must be under 5MB",
    );
  });
});
