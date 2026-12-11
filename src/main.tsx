import { createRoot } from "react-dom/client";
import * as Sentry from "@sentry/react";
import App from "./App.tsx";
import "./index.css";
import { startOfflineSync } from "@/lib/offlineSync";
import { initI18n } from "@/i18n";

// Initialize Sentry for error tracking and performance monitoring
if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.MODE,
    tracesSampleRate: import.meta.env.MODE === 'production' ? 0.1 : 1.0,
    beforeSend(event) {
      // Filter out 404 errors
      if (event.exception?.values?.[0]?.value?.includes('404')) return null;
      // Filter out CORS errors
      if (event.exception?.values?.[0]?.value?.includes('CORS')) return null;
      return event;
    },
  });
}

console.log("[v0] Application starting...");

// Apply saved theme
const savedTheme = localStorage.getItem("theme");
if (savedTheme === "dark" || (!savedTheme && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
  document.documentElement.classList.add("dark");
}

// Register service worker.
//
// The worker URL carries the build id, so every deploy installs a different
// worker: its cache names change with it, the activate handler drops the old
// caches, and a stale worker cannot keep serving the previous index.html.
//
// This registers public/sw.js, the versioned worker. public/service-worker.js
// is the older unversioned worker (it hardcodes the farm-intellect-v1 cache);
// it stays in the repo for reference but nothing registers it any more.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js?v=${__BUILD_ID__}`)
      .then((registration) => {
        setInterval(() => registration.update(), 60 * 1000);

        registration.addEventListener("updatefound", () => {
          const newWorker = registration.installing;
          if (!newWorker) return;
          newWorker.addEventListener("statechange", () => {
            if (newWorker.state === "installed") {
              // Take over immediately instead of waiting for a second visit.
              newWorker.postMessage({ type: "SKIP_WAITING" });
            }
          });
        });
      })
      .catch((error) => {
        console.error("Service worker registration failed:", error);
      });

    // One reload when a new worker takes control, so the page never stays on the
    // old build after the update. Guarded so it cannot loop.
    let reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    });
  });
}

// Start offline sync
try {
  startOfflineSync();
  console.log("[v0] Offline sync started");
} catch (err) {
  console.error("[v0] Offline sync failed:", err);
}

// Get root element
const rootElement = document.getElementById("root");
if (!rootElement) {
  console.error("[v0] Root element not found! Cannot mount React app");
  throw new Error("Root element with id 'root' not found in index.html");
}

// Render app
try {
  await initI18n();
  createRoot(rootElement).render(
    <Sentry.ErrorBoundary fallback={({ error, resetError }) => (
      <div style={{ padding: '20px', color: 'red' }}>
        <h1>Application Error</h1>
        <p>An error occurred: {(error as Error)?.message}</p>
        <button onClick={resetError}>Try again</button>
      </div>
    )} showDialog>
      <App />
    </Sentry.ErrorBoundary>
  );
  console.log("[v0] React app rendered successfully");
} catch (err) {
  console.error("[v0] Failed to render React app:", err);
  Sentry.captureException(err);
  rootElement.innerHTML = '<div style="padding: 20px; color: red;"><h1>Application Error</h1><p>Failed to load the application. Please refresh the page or clear your browser cache.</p></div>';
}
