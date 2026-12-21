"use client";

import type { ContentType } from "@create/contract";
import { useId, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { Fields } from "../form/renderer";
import { errorsUnder, type Errors, type FieldSpec, type Json } from "../form/spec";

/**
 * Editor forms are long flat lists of fields. Here they are cut into a few
 * titled cards (Basics, About, Applications…) so people can scan the page and
 * jump to what they need. Groups and lists become their own card; a field
 * named in `breaks` starts a new card with that title; anything in `aside`
 * (usually Search and sharing) is handed back for the side panel.
 */

/** Hairline and card styles shared by every editor screen. */
export const HAIRLINE = "border-line";
export const CARD = "rounded-[16px] border border-line bg-surface shadow-[0_1px_2px_rgb(22_17_56/0.04),0_12px_32px_-20px_rgb(22_17_56/0.14)]";

export type FormSection = { id: string; title?: string; help?: string; specs: FieldSpec[]; bare: boolean };

export const CONTENT_SECTION_BREAKS: Record<ContentType, Record<string, string>> = {
  programme: {
    title: "Basics",
    description: "Page content",
    audiences: "Audience and focus",
    objectives: "Goals and eligibility",
    impactStatIds: "Figures and images",
  },
  event: { title: "Basics", startsAt: "When and where", description: "Details", registrationOpen: "Registration", heroMediaId: "Image" },
  story: { title: "Basics", body: "Content", consentObtained: "Consent", programmeId: "Links and image" },
  post: { title: "Basics", body: "Content", heroMediaId: "Image" },
  resource: { title: "Basics", description: "Content", fileMediaId: "File or link", audiences: "Audience", coverMediaId: "Cover image" },
  report: { title: "Basics", fileMediaId: "Files" },
  partner: { title: "Basics", approved: "Approval", description: "About and logo" },
  impact_stat: { title: "Figure", source: "Source", verified: "Verification" },
  tour_stop: { title: "School", location: "Where it is", visitDate: "Visit" },
  team_member: { title: "Person", photoMediaId: "Photo and links" },
  page: { title: "Basics" },
};

function isContainer(spec: FieldSpec) {
  return (spec.kind === "group" && !spec.flat) || spec.kind === "list" || spec.kind === "union";
}

export function splitSections(
  specs: readonly FieldSpec[],
  { breaks = {}, aside = [] }: { breaks?: Record<string, string>; aside?: string[] } = {},
): { sections: FormSection[]; aside: FieldSpec[] } {
  const sections: FormSection[] = [];
  const asideSpecs: FieldSpec[] = [];
  let current: FormSection | null = null;
  const close = () => {
    if (current && current.specs.length) sections.push(current);
    current = null;
  };
  for (const spec of specs) {
    if (aside.includes(spec.key)) {
      asideSpecs.push(spec);
      continue;
    }
    if (spec.kind === "divider") {
      close();
      current = { id: spec.key, title: spec.label, help: spec.help, specs: [], bare: false };
      continue;
    }
    if (isContainer(spec)) {
      close();
      sections.push({ id: spec.key, title: spec.label, help: spec.help, specs: [spec], bare: true });
      continue;
    }
    if (breaks[spec.key]) {
      close();
      current = { id: spec.key, title: breaks[spec.key], specs: [], bare: false };
    }
    current ??= { id: spec.key, specs: [], bare: false };
    current.specs.push(spec);
  }
  close();
  return { sections, aside: asideSpecs };
}

/** A titled card. Headings are h2: the editor's title is the page's h1. */
export function SectionCard({
  title,
  help,
  aside,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  help?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  const id = useId();
  return (
    <section aria-labelledby={title ? id : undefined} className={cx(CARD, className)}>
      {title ? (
        <header className="flex items-start justify-between gap-3 px-5 pt-6 sm:px-7">
          <div className="min-w-0">
            <h2 id={id} className="font-display text-[1.375rem] leading-tight font-semibold text-night">
              {title}
            </h2>
            {help ? <p className="mt-1 text-step--1 text-muted">{help}</p> : null}
          </div>
          {aside}
        </header>
      ) : null}
      <div className={cx("px-5 pb-6 sm:px-7 sm:pb-7", title ? "pt-5" : "pt-6 sm:pt-7", bodyClassName)}>{children}</div>
    </section>
  );
}

function specErrors(spec: FieldSpec, errors: Errors) {
  if (spec.kind !== "latlng") return errorsUnder(errors, spec.key);
  return errors.lat || errors.lng ? 1 : 0;
}

function sectionErrors(section: FormSection, errors: Errors) {
  return section.specs.reduce((n, s) => n + specErrors(s, errors), 0);
}

/** The main column: one card per section, all editing the same value. */
export function FormSections({
  sections,
  value,
  onChange,
  errors,
  readOnly,
}: {
  sections: FormSection[];
  value: Json;
  onChange: (next: Json) => void;
  errors: Errors;
  readOnly: boolean;
}) {
  return (
    <div className="flex flex-col gap-6">
      {sections.map((section) => {
        const count = sectionErrors(section, errors);
        return (
          <SectionCard
            key={section.id}
            title={section.title}
            help={section.help}
            aside={
              count ? (
                <span className="shrink-0 rounded-full bg-danger px-2.5 py-0.5 text-step--1 font-semibold text-surface">
                  {count} to fix
                </span>
              ) : null
            }
          >
            <Fields specs={section.specs} value={value} onChange={onChange} errors={errors} readOnly={readOnly} bare={section.bare} />
          </SectionCard>
        );
      })}
    </div>
  );
}
