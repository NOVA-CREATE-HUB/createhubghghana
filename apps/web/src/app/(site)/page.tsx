import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { homeContent } from "@/components/site/home/home-content";
import { ImpactSentence } from "@/components/site/home/impact-sentence";
import { NewsAndPartners } from "@/components/site/home/news-and-partners";
import { Pathways } from "@/components/site/home/pathways";
import { ProgrammeIndex } from "@/components/site/home/programme-index";
import { TourMap } from "@/components/site/tour-map/tour-map";
import { TourStopList } from "@/components/site/tour-map/tour-stop-list";

export default function HomePage() {
  const c = homeContent;
  const hasDemoStops = c.tour.stops.some((s) => s.isDemo);

  return (
    <>
      {/*
        Hero, map and tour share one grid. Phone order: hero, map, tour.
        From lg the map sits in the right column and stays in view (sticky)
        while the hero and the tour list scroll past it.
      */}
      <Container
        as="section"
        aria-labelledby="hero-title"
        className="grid grid-cols-1 gap-x-(--space-gutter) gap-y-(--space-xl) pt-(--space-xl) lg:grid-cols-12 lg:gap-y-(--space-2xl) lg:pt-(--space-xl)"
      >
        <div className="flex flex-col gap-(--space-l) lg:col-span-7 lg:row-start-1 lg:gap-(--space-m) lg:pr-(--space-l)">
          <div className="flex flex-col gap-(--space-s)">
            <h1
              id="hero-title"
              className="max-w-[20ch] font-display text-step-5 font-extrabold tracking-[-0.025em]"
            >
              {c.hero.heading}
            </h1>
            <p className="max-w-(--measure-lead) text-step-1 leading-[1.45]">
              {c.hero.subheading}
            </p>
          </div>
          <Pathways items={c.pathways} headingId="pathways-title" />
        </div>

        <figure className="flex flex-col items-center gap-(--space-s) lg:sticky lg:top-(--space-l) lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-start">
          <TourMap
            stops={c.tour.stops}
            className="w-[min(100%,26rem)] sm:w-[min(100%,30rem)] lg:w-[min(100%,calc((100dvh-8rem)*0.734))]"
          />
          <figcaption className="max-w-[34ch] text-center text-step--1 text-muted">
            Each gold node is a CHSSET school visit; lines follow the tour.
            {hasDemoStops ? " These stops are sample data." : null} Select a
            node for details, or use the list.
          </figcaption>
        </figure>

        <div className="flex flex-col gap-(--space-l) lg:col-span-7 lg:row-start-2 lg:pr-(--space-l)">
          <h2 id="tour-title" className="flex flex-col gap-1">
            <span className="font-poster text-step-5 leading-none text-teal-ink">
              CHSSET
            </span>
            <span className="font-display text-step-3 leading-tight font-bold tracking-[-0.015em]">
              {c.tour.heading}
            </span>
          </h2>
          <p className="max-w-(--measure)">{c.tour.intro}</p>
          <TourStopList stops={c.tour.stops} headingId="tour-title" />
          <ButtonLink
            href={c.tour.programmeHref}
            variant="secondary"
            className="self-start"
          >
            Read about CHSSET
          </ButtonLink>
        </div>
      </Container>

      <ProgrammeIndex data={c.programmes} />
      <ImpactSentence data={c.impact} />
      <NewsAndPartners news={c.news} partners={c.partners} />
    </>
  );
}
