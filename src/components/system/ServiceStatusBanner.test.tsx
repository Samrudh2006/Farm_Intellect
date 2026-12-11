import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";

vi.mock("@/lib/api", () => ({ apiBaseUrl: "https://api.test" }));

import ServiceStatusBanner from "./ServiceStatusBanner";

const respond = (status: number) =>
  vi.fn().mockResolvedValue({ status } as Response);

describe("ServiceStatusBanner", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("stays out of the way when the service answers quickly", async () => {
    vi.stubGlobal("fetch", respond(401));
    render(<ServiceStatusBanner />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1200);
    });
    expect(screen.queryByText(/Checking whether the live services/)).toBeNull();
    expect(screen.queryByText(/not answering right now/)).toBeNull();
  });

  it("shows a quiet checking line while a slow probe is still in flight", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise<Response>(() => {})),
    );
    render(<ServiceStatusBanner />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(700);
    });
    expect(screen.getByText(/Checking whether the live services are reachable/)).toBeTruthy();
    expect(screen.queryByText(/not answering right now/)).toBeNull();
  });

  it("only says the service is down after a real failure", async () => {
    vi.stubGlobal("fetch", respond(500));
    render(<ServiceStatusBanner />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1200);
    });
    expect(screen.getByText(/not answering right now/)).toBeTruthy();
    expect(screen.queryByText(/Checking whether the live services/)).toBeNull();
  });

  it("drops the checking line the moment the probe fails, after it has painted", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise<Response>((resolve) => {
        setTimeout(() => resolve({ status: 500 } as Response), 900);
      })),
    );
    render(<ServiceStatusBanner />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(700);
    });
    expect(screen.getByText(/Checking whether the live services are reachable/)).toBeTruthy();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(screen.getByText(/not answering right now/)).toBeTruthy();
    expect(screen.queryByText(/Checking whether the live services/)).toBeNull();
  });

  it("treats a 404 as down, because this probe can only be the API", async () => {
    vi.stubGlobal("fetch", respond(404));
    render(<ServiceStatusBanner />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1200);
    });
    expect(screen.getByText(/not answering right now/)).toBeTruthy();
  });
});
