import { useCallback, useEffect, useState } from "react";
import { apiBaseUrl } from "@/lib/api";

/**
 * One honest line when the API behind the page is not answering.
 *
 * The site is served from two hosts (Vercel and the GitHub Pages mirror) and
 * the Express API is a single serverless function. When that function is down,
 * failing or capped, every AI call fails on its own with a toast, which reads
 * like a bug in the page. This says what is actually happening, once, at the
 * top, and gets out of the way when the service answers again.
 *
 * A probe is a success if anything answers at all: a 401 or a 404 still means
 * the server is there. Only a network failure or a 5xx counts as down.
 *
 * The path is a prefixed API route, not /health: on Vercel the SPA rewrite
 * answers any unknown path with the app shell and a 200, so an unprefixed
 * probe reports a dead API as healthy. /api/metrics needs a session, so 401 or
 * 403 means the server answered; 404 means nothing is there; 5xx is down.
 */

const PROBE_TIMEOUT_MS = 8000;
const CHECKING_DELAY_MS = 600;
const RECHECK_MS = 60000;

type Status = "checking" | "up" | "down";

const probe = async (signal: AbortSignal): Promise<Status> => {
  try {
    const response = await fetch(`${apiBaseUrl}/api/metrics`, {
      signal,
      headers: { Accept: "application/json" },
    });
    const status = response.status;
    return status === 404 || status >= 500 ? "down" : "up";
  } catch {
    return "down";
  }
};

const ServiceStatusBanner = () => {
  const [status, setStatus] = useState<Status>("checking");
  // A slow probe should look like it is working, not like the site is broken.
  // The quiet strip only appears if the probe is still running after this delay,
  // so a healthy site never flashes anything.
  const [showChecking, setShowChecking] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const check = useCallback(async () => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
    const next = await probe(controller.signal);
    window.clearTimeout(timeout);
    setStatus(next);
    return next;
  }, []);

  useEffect(() => {
    if (status !== "checking") {
      setShowChecking(false);
      return;
    }
    const delay = window.setTimeout(() => setShowChecking(true), CHECKING_DELAY_MS);
    return () => window.clearTimeout(delay);
  }, [status]);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    const run = async () => {
      await check();
      if (!cancelled) {
        timer = window.setTimeout(run, RECHECK_MS);
      }
    };
    void run();

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [check]);

  if (status === "checking" && showChecking && !dismissed) {
    return (
      <div
        key="checking"
        role="status"
        aria-live="polite"
        className="border-b border-border bg-muted/60 px-4 py-1.5 text-xs text-muted-foreground"
      >
        <div className="mx-auto flex max-w-5xl items-center gap-2">
          <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-muted-foreground/60" />
          <span>Checking whether the live services are reachable…</span>
        </div>
      </div>
    );
  }

  if (status !== "down" || dismissed) return null;

  return (
    <div
      key="down"
      role="status"
      aria-live="polite"
      className="border-b border-amber-300/60 bg-amber-50 px-4 py-2 text-amber-950"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="font-semibold">Live services are not answering right now.</span>
        <span className="text-amber-900">
          You can keep browsing and anything already loaded still works. Crop advice, disease
          detection and price forecasts stay off until the service is back.
        </span>
        <button
          type="button"
          className="ml-auto rounded border border-amber-400 px-2 py-0.5 font-medium hover:bg-amber-100 disabled:opacity-60 max-md:min-h-[44px]"
          disabled={retrying}
          onClick={async () => {
            setRetrying(true);
            const next = await check();
            setRetrying(false);
            if (next === "up") setDismissed(true);
          }}
        >
          {retrying ? "Checking..." : "Check again"}
        </button>
        <button
          type="button"
          className="rounded px-2 py-0.5 text-amber-900 underline underline-offset-2 max-md:min-h-[44px]"
          onClick={() => setDismissed(true)}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
};

export default ServiceStatusBanner;
