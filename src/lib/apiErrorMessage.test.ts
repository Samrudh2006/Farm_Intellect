import { describe, it, expect } from "vitest";
import { describeApiFailure } from "./apiErrorMessage";
import { ApiError } from "./api";

describe("describeApiFailure", () => {
  it("says the service is not answering for 5xx and 404", () => {
    expect(describeApiFailure(new ApiError("Request failed", 500), "Your fields list")).toMatch(
      /Your fields list is unavailable on this deployment/,
    );
    expect(describeApiFailure(new ApiError("Request failed", 404), "Disease detection")).toMatch(/not answering/);
  });

  it("says the browser could not reach it when there is no status", () => {
    expect(describeApiFailure(new Error("Failed to fetch"), "Your sensor list")).toMatch(
      /could not reach the service/,
    );
    expect(describeApiFailure(undefined, "Your sensor list")).toMatch(/could not reach the service/);
  });

  it("asks for a sign-in on 401 and 403", () => {
    expect(describeApiFailure(new ApiError("nope", 401), "The document library")).toMatch(/sign in again/);
    expect(describeApiFailure(new ApiError("nope", 403), "The upload")).toMatch(/sign in again/);
  });

  it("keeps a real validation message", () => {
    expect(describeApiFailure(new ApiError("Image must be under 5MB", 400), "The upload")).toBe(
      "Image must be under 5MB",
    );
  });
});
