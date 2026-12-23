import { siteConfig } from "@/lib/config/site";
import { subsites } from "@/lib/config/subsites";

const PORTFOLIO_HOSTS: readonly string[] = [
  siteConfig.domain,
  `www.${siteConfig.domain}`,
];

const SUBSITE_HOSTS: readonly string[] = Object.values(subsites).map(
  subsite => new URL(subsite.origin).hostname
);

/** The portfolio itself: the only host that sends the custom events. */
export function isPortfolioHost(hostname: string) {
  return PORTFOLIO_HOSTS.includes(hostname);
}

/** A package page on its own host: PostHog's automatic events only. */
export function isSubsiteHost(hostname: string) {
  return SUBSITE_HOSTS.includes(hostname);
}

/**
 * An allowlist, so localhost, a LAN address and every `*.vercel.app` preview
 * stay out without being named.
 */
export function isProductionHost(hostname: string) {
  return isPortfolioHost(hostname) || isSubsiteHost(hostname);
}

/** The experiments keep their pageviews but do not count as portfolio reading. */
export function isExperimentPath(pathname: string) {
  return pathname === "/localhost" || pathname.startsWith("/localhost/");
}
