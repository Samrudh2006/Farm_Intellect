import { supabase, hasSupabaseEnv } from "@/integrations/supabase/client";
import { enqueueOfflineRequest } from "@/lib/offlineSync";

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;

// Callers pass paths that start with /api, so the base has to end with that same /api root
// exactly once. The Pages build sets a bare origin (https://farm-intellect.onrender.com)
// and the Vercel build has no env var, so both end up with the /api root here instead of one
// host requesting /api/api/... and the other dropping it.
const getApiBaseUrl = (): string => {
  const withApiRoot = (base: string) => (/\/api$/.test(base) ? base : `${base}/api`);

  if (configuredBaseUrl) {
    return withApiRoot(configuredBaseUrl.replace(/\/+$/, ""));
  }

  if (import.meta.env.DEV) {
    return "http://localhost:3001/api";
  }

  return "/api";
};

export const apiBaseUrl = getApiBaseUrl();

// A path may or may not repeat the /api root the base already carries.
export const apiUrl = (path: string): string =>
  `${apiBaseUrl}${path.replace(/^\/api(?=\/|$)/, "")}`;

export class ApiError extends Error {
  status: number;
  queued?: boolean;
  /**
   * Whether the request carried a Supabase session token. A 401 on a request
   * that carried one is the server refusing a session the browser still holds,
   * which is a different problem from a browser with no session at all.
   */
  hadSession?: boolean;

  constructor(message: string, status: number, hadSession?: boolean) {
    super(message);
    this.status = status;
    this.hadSession = hadSession;
  }
}

export const apiFetch = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const { data: { session } } = await supabase.auth.getSession();
  const headers = new Headers(init.headers ?? {});
  const method = (init.method || "GET").toUpperCase();
  const canQueue = method !== "GET" && !(init.body instanceof FormData);

  if (!(init.body instanceof FormData) && init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  headers.set("Accept", headers.get("Accept") || "application/json");

  if (session?.access_token) {
    headers.set("Authorization", `Bearer ${session.access_token}`);
  }

  if (typeof navigator !== "undefined" && !navigator.onLine && canQueue) {
    enqueueOfflineRequest({
      url: apiUrl(path),
      method,
      headers: Object.fromEntries(headers.entries()),
      body: typeof init.body === "string" ? init.body : init.body ? JSON.stringify(init.body) : undefined,
    });
    const error = new ApiError("Request queued for sync while offline.", 0);
    error.queued = true;
    throw error;
  }

  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      ...init,
      headers,
    });
  } catch (error) {
    if (canQueue) {
      enqueueOfflineRequest({
        url: apiUrl(path),
        method,
        headers: Object.fromEntries(headers.entries()),
        body: typeof init.body === "string" ? init.body : init.body ? JSON.stringify(init.body) : undefined,
      });
      const queuedError = new ApiError("Network error. Request queued for sync.", 0);
      queuedError.queued = true;
      throw queuedError;
    }
    throw error;
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;

    try {
      const payload = await response.json();
      message = payload.error || payload.message || message;
    } catch {
      // keep default message
    }

    throw new ApiError(message, response.status, Boolean(session?.access_token));
  }

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json() as Promise<T>;
  }

  return undefined as T;
};
