import Link from "next/link";
import type { ReactNode } from "react";
import type { Section } from "@create/contract";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ImageSlot } from "@/components/ui/image-slot";
import { RichText } from "@/components/ui/rich-text";
import { cx } from "@/components/ui/cx";
import { listContent, type Media } from "@/lib/public-api";
import { CalmNotice } from "../calm-notice";
import { DownloadList, reportRow, resourceRow } from "../downloads";
import { ContactForm, PartnershipForm, SchoolInterestForm, StudentApplicationForm, VolunteerForm } from "../forms/public-forms";
import { ImpactSentence } from "../impact";
import { PartnerWall } from "../lists";
import { ProgrammeRows } from "../programme-rows";
import { applyingProgrammes, schoolProgrammes } from "../programme-options";

/**
 * Renders a CMS page's sections (the contract's section union). Every kind
 * has its own treatment; there is no free-form HTML.
 */

function headingId(s: Section) {
  return `section-${s.id}`;
}

function Heading({ s, text }: { s: Section; text: string }) {
  if (!text) return null;
  return (
    <h2 id={headingId(s)} className="max-w-[22ch] font-display text-[clamp(2rem,3.2vw,2.75rem)] leading-[1.02] font-semibold">
      {text}
    </h2>
  );
}

function Band({ s, children, className, label }: { s: Section; children: ReactNode; className?: string; label?: string }) {
  return (
    <section aria-labelledby={label ? headingId(s) : undefined} className={cx("py-(--space-xl) md:py-16", className)}>
      <Container className="flex flex-col gap-(--space-m)">{children}</Container>
    </section>
  );
}

const CALLOUT_TONE = {
  info: "border-teal bg-lagoon",
  highlight: "border-sika bg-surface",
  notice: "border-night bg-mist",
} as const;

/** Solid cards with 12px corners, like the v6 home page. */
const CARD = "rounded-[12px] border border-line bg-surface";

async function FormSection({ s }: { s: Extract<Section, { kind: "form" }> }) {
  const forms = {
    contact: () => <ContactForm id={s.id} />,
    volunteer: () => <VolunteerForm id={s.id} />,
    partnership: () => <PartnershipForm id={s.id} />,
    school_interest: async () => <SchoolInterestForm id={s.id} programmes={await schoolProgrammes()} />,
    student_application: async () => <StudentApplicationForm id={s.id} programmes={await applyingProgrammes()} />,
    event_registration: () => (
      <p>
        To register for an event, choose it on the{" "}
        <Link className="link" href="/events">
          events page
        </Link>
        .
      </p>
    ),
  } as const;
  return (
    <Band s={s} label={s.heading}>
      <div className="grid gap-(--space-l) lg:grid-cols-12 lg:gap-(--space-gutter)">
        <div className="flex flex-col gap-(--space-s) lg:col-span-4">
          <Heading s={s} text={s.heading} />
          {s.intro ? <p className="text-muted">{s.intro}</p> : null}
        </div>
        <div className={cx(CARD, "p-(--space-m) sm:p-(--space-l) lg:col-span-8")}>{await forms[s.formType]()}</div>
      </div>
    </Band>
  );
}

type Of<K extends Section["kind"]> = Extract<Section, { kind: K }>;
type MediaMap = Record<string, Media>;

function RichTextSection({ s }: { s: Of<"rich_text"> }) {
  return (
    <Band s={s} label={s.heading}>
      <Heading s={s} text={s.heading} />
      <RichText value={s.body} headingOffset={s.heading ? 1 : 0} />
    </Band>
  );
}

function CalloutSection({ s }: { s: Of<"callout"> }) {
  return (
    <Band s={s}>
      <aside className={cx("flex max-w-(--measure) flex-col gap-(--space-xs) rounded-[12px] border border-l-[6px] p-(--space-m) sm:p-(--space-l)", CALLOUT_TONE[s.tone])}>
        <p className="font-display text-step-2 leading-[1.1] font-semibold">{s.title}</p>
        <RichText value={s.body} />
        {s.link?.href ? (
          <Link className="link self-start font-semibold" href={s.link.href}>
            {s.link.label}
          </Link>
        ) : null}
      </aside>
    </Band>
  );
}

async function StatsSection({ s }: { s: Of<"stats_strip"> }) {
  const stats = await listContent("impact_stat", { ids: s.statIds });
  if (stats.unavailable) {
    return (
      <Band s={s}>
        <CalmNotice what="these figures" />
      </Band>
    );
  }
  return <ImpactSentence heading={s.heading || "Our reach so far"} stats={stats.items} />;
}

async function ProgrammeListSection({ s }: { s: Of<"programme_list"> }) {
  const res = await listContent("programme", s.programmeIds.length ? { ids: s.programmeIds } : {});
  const items = s.includePlanned ? res.items : res.items.filter((p) => p.data.programmeStatus !== "planned");
  return (
    <Band s={s} label={s.heading}>
      <Heading s={s} text={s.heading} />
      {s.intro ? <p className="max-w-(--measure-lead) text-step-1 text-muted">{s.intro}</p> : null}
      {res.unavailable ? <CalmNotice what="programmes" /> : <ProgrammeRows items={items} />}
    </Band>
  );
}

function CtaSection({ s }: { s: Of<"cta"> }) {
  return (
    <section aria-labelledby={headingId(s)} className="on-night border-t border-white/15 bg-night py-(--space-section) text-paper">
      <Container className="flex flex-col gap-(--space-m)">
        <h2 id={headingId(s)} className="max-w-[22ch] font-display text-[clamp(2.125rem,3.4vw,2.875rem)] leading-[1.02] font-semibold text-paper!">
          {s.heading}
        </h2>
        {s.body ? <p className="max-w-(--measure-lead) text-step-1 text-on-night-muted">{s.body}</p> : null}
        <div className="flex flex-wrap gap-(--space-xs)">
          {s.primary.href ? (
            <ButtonLink href={s.primary.href} variant="join" size="lg" className="text-night!">
              {s.primary.label}
            </ButtonLink>
          ) : null}
          {s.secondary?.href ? (
            <ButtonLink href={s.secondary.href} variant="secondary" size="lg" className="border-paper text-paper! hover:bg-paper hover:text-night!">
              {s.secondary.label}
            </ButtonLink>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

function FaqSection({ s }: { s: Of<"faq"> }) {
  return (
    <Band s={s} label={s.heading}>
      <Heading s={s} text={s.heading || "Questions and answers"} />
      <div className="max-w-(--measure) border-t-2 border-night">
        {s.items.map((item) => (
          <details key={item.question} className="group border-b border-line">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-(--space-s) py-(--space-s) font-display text-step-1 font-semibold [&::-webkit-details-marker]:hidden">
              {item.question}
              <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-[8px] border-2 border-night transition-colors group-open:bg-sika motion-reduce:transition-none">
                <span className="text-step-0 leading-none group-open:hidden">+</span>
                <span className="hidden text-step-0 leading-none group-open:inline">−</span>
              </span>
            </summary>
            <RichText value={item.answer} className="pb-(--space-m)" />
          </details>
        ))}
      </div>
    </Band>
  );
}

function ImageSection({ s, media }: { s: Of<"image">; media: MediaMap }) {
  const image = s.imageMediaId ? (media[s.imageMediaId] ?? null) : null;
  if (!image) return null;
  return (
    <Band s={s}>
      <ImageSlot media={{ ...image, caption: s.caption || image.caption }} seed={s.id} ratio="16 / 9" className={s.layout === "wide" ? "" : "max-w-4xl"} />
    </Band>
  );
}

async function DownloadsSection({ s }: { s: Of<"downloads"> }) {
  const [resources, reports] = await Promise.all([
    listContent("resource", { ids: s.resourceIds }),
    listContent("report", { ids: s.reportIds }),
  ]);
  return (
    <Band s={s} label={s.heading}>
      <Heading s={s} text={s.heading || "Downloads"} />
      <DownloadList rows={[...resources.items.map(resourceRow), ...reports.items.map(reportRow)]} empty="Files will appear here when they are published." />
    </Band>
  );
}

async function PartnerWallSection({ s }: { s: Of<"partner_wall"> }) {
  const res = await listContent("partner");
  const partners = s.tier === "all" ? res.items : res.items.filter((p) => p.data.tier === s.tier);
  return (
    <Band s={s} label={s.heading}>
      <Heading s={s} text={s.heading} />
      {res.unavailable ? <CalmNotice what="our partners" /> : <PartnerWall partners={partners} />}
    </Band>
  );
}

function SectionView({ s, media }: { s: Section; media: MediaMap }) {
  switch (s.kind) {
    case "rich_text":
      return <RichTextSection s={s} />;
    case "callout":
      return <CalloutSection s={s} />;
    case "stats_strip":
      return <StatsSection s={s} />;
    case "programme_list":
      return <ProgrammeListSection s={s} />;
    case "cta":
      return <CtaSection s={s} />;
    case "faq":
      return <FaqSection s={s} />;
    case "image":
      return <ImageSection s={s} media={media} />;
    case "downloads":
      return <DownloadsSection s={s} />;
    case "partner_wall":
      return <PartnerWallSection s={s} />;
    case "form":
      return <FormSection s={s} />;
    default:
      return null;
  }
}

export function PageSections({ sections, media }: { sections: Section[]; media: Record<string, Media> }) {
  return sections.map((s) => <SectionView key={s.id} s={s} media={media} />);
}
