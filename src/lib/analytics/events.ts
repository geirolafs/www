import posthog from "posthog-js";

/**
 * Every custom event the site sends, with its properties. Triggers and
 * definitions are in ANALYTICS.md; keep the two in step.
 */
export interface AnalyticsEvents {
  section_viewed: { section_id: string; section_name: string; section_index: number };
  project_viewed: { project_id: string; project_name: string };
  project_clicked: {
    project_id: string;
    project_name: string;
    interaction_type: "external_site";
  };
  article_viewed: { article_slug: string; article_title: string };
  scroll_depth_reached: { depth: number; pathname: string };
  engagement_milestone: { active_seconds: number; pathname: string };
  cv_downloaded: { source_section: string; file_name: string };
  contact_clicked: { contact_method: "email"; source_section: string };
  social_clicked: { platform: string; source_section: string };
  outbound_link_clicked: { destination_domain: string; source_section: string };
  error_retry_clicked: Record<string, never>;
}

export function capture<Name extends keyof AnalyticsEvents>(
  name: Name,
  properties: AnalyticsEvents[Name]
) {
  posthog.capture(name, properties);
}
