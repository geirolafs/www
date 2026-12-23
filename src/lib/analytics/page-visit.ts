import { capture } from "@/lib/analytics/events";

/** How long something must stay in view, without a break, to count as seen. */
const DWELL_MS = 1500;
/** How long after the last input a visitor still counts as reading. */
const GRACE_MS = 30_000;
const TICK_MS = 1000;
const MILESTONES_S = [15, 30, 60, 120, 300];
const DEPTHS = [25, 50, 75, 90];
/** Shorter pages than this many viewports have no scroll depth worth the name. */
const MIN_SCROLL_VIEWPORTS = 1.5;

/** In steps of 5%, fine enough to notice half a viewport of a tall section. */
const THRESHOLDS = Array.from({ length: 21 }, (_, step) => step / 20);

interface Exposure {
  /** When the current unbroken stretch in view began; null while out of view. */
  since: number | null;
  /** Stayed long enough. Sent as soon as the visitor has interacted. */
  seen: boolean;
}

/** Half of the element, or half of the viewport if the element is taller. */
function isExposed(visibleHeight: number, height: number) {
  return visibleHeight > 0 && visibleHeight >= Math.min(height, window.innerHeight) / 2;
}

function isExposedNow(target: Element) {
  const { top, bottom, height } = target.getBoundingClientRect();
  const visibleHeight = Math.min(bottom, window.innerHeight) - Math.max(top, 0);
  return isExposed(visibleHeight, height);
}

function captureExposure({ dataset }: HTMLElement) {
  const { track, trackId = "", trackName = "", trackIndex } = dataset;
  if (track === "section") {
    capture("section_viewed", {
      section_id: trackId,
      section_name: trackName,
      section_index: Number(trackIndex),
    });
  } else if (track === "project") {
    capture("project_viewed", { project_id: trackId, project_name: trackName });
  } else if (track === "article") {
    capture("article_viewed", { article_slug: trackId, article_title: trackName });
  }
}

/**
 * Follows one visit to one page: what was seen, how far down, and for how long
 * the visitor was active. Each event fires at most once per visit.
 *
 * Nothing is sent before the first real input (pointer, wheel, touch or key).
 * What was seen and the time until then are kept and sent after it, so a
 * reader loses nothing and a page opened by a script stays silent.
 *
 * A single one-second timer does all the checks and stops while the tab is
 * hidden. There is no scroll listener.
 */
export function trackPageVisit(pathname: string) {
  const exposures = new Map<Element, Exposure>();
  const milestones = [...MILESTONES_S];
  const depths = [...DEPTHS];
  let hasInteracted = false;
  let activeMs = 0;
  let lastInput = performance.now();
  let lastTick = lastInput;
  let timer: ReturnType<typeof setInterval> | undefined;

  const settleExposure = (target: Element, exposure: Exposure, now: number) => {
    if (exposure.since === null) {
      return;
    }
    // In view but not yet faded in by the scroll reveal: not seen.
    if (target.closest("[data-reveal-armed]")) {
      exposure.since = now;
    } else if (now - exposure.since >= DWELL_MS) {
      exposure.seen = true;
    }
  };

  const observer = new IntersectionObserver(
    entries => {
      const now = performance.now();
      for (const entry of entries) {
        const exposure = exposures.get(entry.target);
        if (!exposure) {
          continue;
        }
        if (isExposed(entry.intersectionRect.height, entry.boundingClientRect.height)) {
          exposure.since ??= now;
        } else {
          settleExposure(entry.target, exposure, now);
          exposure.since = null;
        }
      }
    },
    { threshold: THRESHOLDS }
  );

  const sendExposures = (now: number) => {
    for (const [target, exposure] of exposures) {
      // The observer reports a very tall element only every few hundred
      // pixels, so its position is measured again here.
      if (isExposedNow(target)) {
        exposure.since ??= now;
      } else {
        exposure.since = null;
      }
      settleExposure(target, exposure, now);
      if (exposure.seen && hasInteracted) {
        observer.unobserve(target);
        exposures.delete(target);
        captureExposure(target as HTMLElement);
      }
    }
  };

  const sendDepths = () => {
    const { scrollHeight, clientHeight } = document.documentElement;
    if (depths.length === 0 || scrollHeight < clientHeight * MIN_SCROLL_VIEWPORTS) {
      return;
    }
    const percent = (window.scrollY / (scrollHeight - clientHeight)) * 100;
    while (depths.length > 0 && percent >= depths[0]) {
      capture("scroll_depth_reached", { depth: depths.shift() ?? 0, pathname });
    }
  };

  const sendMilestones = () => {
    while (milestones.length > 0 && activeMs >= milestones[0] * 1000) {
      capture("engagement_milestone", {
        active_seconds: milestones.shift() ?? 0,
        pathname,
      });
    }
  };

  const tick = () => {
    const now = performance.now();
    if (now - lastInput <= GRACE_MS) {
      // Capped, so a laptop waking from sleep does not add the night.
      activeMs += Math.min(now - lastTick, TICK_MS * 2);
    }
    lastTick = now;
    sendExposures(now);
    if (hasInteracted) {
      sendDepths();
      sendMilestones();
    }
    if (exposures.size + depths.length + milestones.length === 0) {
      clearInterval(timer);
    }
  };

  const resume = () => {
    const now = performance.now();
    lastTick = now;
    lastInput = now;
    clearInterval(timer);
    timer = setInterval(tick, TICK_MS);
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      tick();
      clearInterval(timer);
      return;
    }
    const now = performance.now();
    for (const exposure of exposures.values()) {
      if (exposure.since !== null) {
        exposure.since = now;
      }
    }
    resume();
  };

  const onInput = (event: Event) => {
    // Browsers send a motionless `pointermove` when the page moves under a
    // resting cursor.
    if (
      event instanceof PointerEvent &&
      event.type === "pointermove" &&
      event.movementX === 0 &&
      event.movementY === 0
    ) {
      return;
    }
    hasInteracted = true;
    lastInput = performance.now();
  };

  for (const target of document.querySelectorAll("[data-track]")) {
    exposures.set(target, { since: null, seen: false });
    observer.observe(target);
  }

  const inputs = ["pointermove", "pointerdown", "wheel", "touchmove", "keydown"];
  for (const type of inputs) {
    window.addEventListener(type, onInput, { passive: true });
  }
  document.addEventListener("visibilitychange", onVisibilityChange);
  if (!document.hidden) {
    resume();
  }

  return () => {
    clearInterval(timer);
    observer.disconnect();
    document.removeEventListener("visibilitychange", onVisibilityChange);
    for (const type of inputs) {
      window.removeEventListener(type, onInput);
    }
  };
}
