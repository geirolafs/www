import type { CSSProperties } from "react";
import { EntryRow } from "@/app/components/home/entry-row";
import { SectionWrapper } from "@/app/components/home/section-wrapper";
import type { SectionId } from "@/lib/analytics/attributes";
import {
  type AwardsSectionContent,
  awardsContent,
  type ExperienceSectionContent,
  experienceContent,
  selectedWorkContent,
} from "@/lib/content/home";

/**
 * Awards and Experience share a rhythm: 72 between mobile groups, 48 on
 * desktop. Selected Work's longer summaries get the roomier `gap-project`.
 */
function EntrySection({
  id,
  content,
  track,
  listClassName = "gap-group lg:gap-y-xl",
}: {
  id: string;
  content: AwardsSectionContent | ExperienceSectionContent | typeof selectedWorkContent;
  track: SectionId;
  listClassName?: string;
}) {
  return (
    <SectionWrapper id={id} label={content.label} reveal="items" track={track}>
      <ul
        className={`flex flex-col lg:col-span-8 lg:grid lg:grid-cols-subgrid lg:gap-x-md ${listClassName}`}
        style={{ "--entry-year-gap": "var(--spacing-xs)" } as CSSProperties}
      >
        {content.entries.map((entry, index) => (
          <EntryRow index={index + 1} key={entry.title} {...entry} />
        ))}
      </ul>
    </SectionWrapper>
  );
}

export function SelectedWork() {
  return (
    <EntrySection
      content={selectedWorkContent}
      id="selected-work-heading"
      listClassName="gap-project"
      track="selected-projects"
    />
  );
}

export function Experience() {
  return (
    <EntrySection
      content={experienceContent}
      id="experience-heading"
      track="experience"
    />
  );
}

export function Awards() {
  return <EntrySection content={awardsContent} id="awards-heading" track="awards" />;
}
