import { supabase, hasSupabaseEnv } from "@/integrations/supabase/client";
import { buildOfflineUrl, enqueueOfflineRequest } from "@/lib/offlineSync";

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;

// Determine API base URL based on environment
const getApiBaseUrl = (): string => {
  // If explicitly configured via env var, use that (e.g., external backend URL)
  if (configuredBaseUrl) {
    return configuredBaseUrl.replace(/\/$/, "");
  }
  
  // In development, use localhost:3001 (local Express backend)
  if (import.meta.env.DEV) {
    return "http://localhost:3001";
  }
  
  // In production (Vercel), use /api (backend runs on same Vercel project)
  return "/api";
};

export const apiBaseUrl = getApiBaseUrl();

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
      url: buildOfflineUrl(path),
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
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers,
    });
  } catch (error) {
    if (canQueue) {
      enqueueOfflineRequest({
        url: buildOfflineUrl(path),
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
