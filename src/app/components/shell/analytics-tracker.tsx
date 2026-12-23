"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { isExperimentPath, isPortfolioHost } from "@/lib/analytics/environment";
import { trackLinkClicks } from "@/lib/analytics/link-clicks";
import { trackPageVisit } from "@/lib/analytics/page-visit";

/**
 * Sends the custom events in ANALYTICS.md. Renders nothing; it reads the
 * `data-track*` attributes the server components leave in the markup.
 *
 * Needs a `<Suspense>` above it: `usePathname` suspends while a note route
 * with an unknown slug prerenders.
 */
export function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (isPortfolioHost(window.location.hostname)) {
      return trackLinkClicks();
    }
  }, []);

  useEffect(() => {
    if (isPortfolioHost(window.location.hostname) && !isExperimentPath(pathname)) {
      return trackPageVisit(pathname);
    }
  }, [pathname]);

  return null;
}
