import { capture } from "@/lib/analytics/events";
import { siteConfig } from "@/lib/config/site";

const PLATFORMS = new Map(
  Object.entries(siteConfig.social).map(([platform, href]) => [
    new URL(href).href,
    platform === "twitter" ? "x" : platform,
  ])
);

const MIDDLE_BUTTON = 1;

/** Where on the page a link sits: the nearest tracked section or named source. */
function sourceOf(anchor: Element) {
  const source = anchor.closest<HTMLElement>(
    "[data-track-source], [data-track='section']"
  );
  return source?.dataset.trackSource ?? source?.dataset.trackId ?? "page";
}

/** Sends exactly one event per link, the first that fits. */
function captureLink(anchor: HTMLAnchorElement) {
  const url = new URL(anchor.href);
  const source_section = sourceOf(anchor);

  if (url.protocol === "mailto:") {
    if (url.pathname === siteConfig.email) {
      capture("contact_clicked", { contact_method: "email", source_section });
    }
    return;
  }

  if (url.origin === window.location.origin) {
    if (url.pathname === siteConfig.cv.path) {
      capture("cv_downloaded", { source_section, file_name: url.pathname.slice(1) });
    }
    // Other in-site links are the next page's `$pageview`.
    return;
  }

  if (!url.protocol.startsWith("http")) {
    return;
  }

  const platform = PLATFORMS.get(url.href);
  if (platform) {
    capture("social_clicked", { platform, source_section });
    return;
  }

  const project = anchor.closest<HTMLElement>("[data-track='project']");
  if (project) {
    capture("project_clicked", {
      project_id: project.dataset.trackId ?? "",
      project_name: project.dataset.trackName ?? "",
      interaction_type: "external_site",
    });
    return;
  }

  capture("outbound_link_clicked", {
    destination_domain: url.hostname,
    source_section,
  });
}

/**
 * One listener on the document, so links in server components and MDX are
 * covered without shipping any of them as client code.
 */
export function trackLinkClicks() {
  const onClick = (event: MouseEvent) => {
    // `auxclick` also fires for the right button, which opens nothing. The
    // second click of a double click is not a second visit.
    if (
      (event.type === "auxclick" && event.button !== MIDDLE_BUTTON) ||
      event.detail > 1
    ) {
      return;
    }
    const anchor =
      event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>("a[href]")
        : null;
    if (!anchor) {
      return;
    }
    // A cancelled click opened nothing (the /localhost reel scrolls instead).
    // Next's <Link> also cancels, but only for in-site links it then opens.
    if (event.defaultPrevented && anchor.origin !== window.location.origin) {
      return;
    }
    captureLink(anchor);
  };

  document.addEventListener("click", onClick);
  document.addEventListener("auxclick", onClick);
  return () => {
    document.removeEventListener("click", onClick);
    document.removeEventListener("auxclick", onClick);
  };
}
