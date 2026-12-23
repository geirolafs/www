/**
 * The `data-track*` attributes that server components put in the markup and
 * the tracker reads. They hold stable ids, so events never depend on copy,
 * class names or DOM order.
 */

/** In home page order: `section_index` is the position here, from 1. */
const SECTIONS = [
  { id: "introduction", name: "Introduction" },
  { id: "selected-projects", name: "Selected projects" },
  { id: "portfolio-carousel", name: "Portfolio carousel" },
  { id: "how-i-work", name: "How I work" },
  { id: "experience", name: "Work experience" },
  { id: "awards", name: "Awards" },
  { id: "contact-footer", name: "Contact footer" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

export function trackSection(id: SectionId) {
  const index = SECTIONS.findIndex(section => section.id === id);
  return {
    "data-track": "section",
    "data-track-id": id,
    "data-track-index": index + 1,
    "data-track-name": SECTIONS[index].name,
  };
}

export function trackProject(id: string, name: string) {
  return { "data-track": "project", "data-track-id": id, "data-track-name": name };
}

export function trackArticle(slug: string, title: string) {
  return {
    "data-track": "article",
    "data-track-id": slug,
    "data-track-name": title,
    "data-track-source": "article",
  };
}
