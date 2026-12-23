import posthog from "posthog-js";
import { isProductionHost, isSubsiteHost } from "@/lib/analytics/environment";
import { applyInternalMark, takeInternalParam } from "@/lib/analytics/internal-traffic";

// Only with a token. Without one PostHog logs a critical error and the
// client entry never finishes booting — nothing hydrates, no effect runs.
const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const { hostname } = window.location;

if (token && isProductionHost(hostname)) {
  const internalAction = takeInternalParam();

  posthog.init(token, {
    api_host: "/ingest",
    ui_host: "https://eu.posthog.com",
    defaults: "2026-01-30",
    capture_exceptions: true,
    // The package pages set whatever a visitor types as ordinary text, which
    // session replay's input masking does not cover. `strictMinimumDuration`
    // restates the value `defaults` gives, since this object replaces it.
    ...(isSubsiteHost(hostname) && {
      session_recording: { strictMinimumDuration: true, maskTextSelector: "*" },
    }),
    // `loaded` runs before the first pageview, so that one is marked too.
    loaded: instance => {
      if (internalAction) {
        applyInternalMark(instance, internalAction);
      }
    },
  });
}
