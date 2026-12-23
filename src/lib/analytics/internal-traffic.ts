import type { PostHog } from "posthog-js";

const PARAM = "internal";

/**
 * Reads `?internal=1` or `?internal=0` and takes it out of the address bar, so
 * it reaches neither `$current_url` nor a link copied from there.
 */
export function takeInternalParam(): "mark" | "unmark" | null {
  const url = new URL(window.location.href);
  const value = url.searchParams.get(PARAM);
  if (value !== "1" && value !== "0") {
    return null;
  }
  url.searchParams.delete(PARAM);
  window.history.replaceState(window.history.state, "", url);
  return value === "1" ? "mark" : "unmark";
}

/**
 * Marks this browser with PostHog's own `$internal_or_test_user`, which the
 * project's test-account filter reads, plus `is_internal` on every event.
 * PostHog keeps both in this browser's storage, so once is enough.
 *
 * Unmarking starts a new anonymous visitor instead of clearing the flag:
 * clearing it would put the browser's old internal visits back in the reports.
 */
export function applyInternalMark(
  posthog: Pick<PostHog, "register" | "reset" | "setInternalOrTestUser">,
  action: "mark" | "unmark"
) {
  if (action === "mark") {
    posthog.setInternalOrTestUser();
    posthog.register({ is_internal: true });
  } else {
    posthog.reset();
  }
}
