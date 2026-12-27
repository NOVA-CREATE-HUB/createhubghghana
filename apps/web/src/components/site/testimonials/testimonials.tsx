import { listContent } from "@/lib/public-api";
import { shortNameOf } from "@/components/site/view";
import { TestimonialItem, type TestimonialCard } from "./card";
import { Marquee } from "./marquee";
import "./testimonials.css";

/**
 * Published testimonials as cards. A testimonial is a published story from the CMS: its
 * summary is the quote and its subject description says who said it.
 */
export async function loadTestimonials(): Promise<{ cards: TestimonialCard[]; allSample: boolean; unavailable: boolean }> {
  const [stories, programmes] = await Promise.all([listContent("story"), listContent("programme")]);
  const names = new Map(programmes.items.map((p) => [p.id, shortNameOf(p.data)]));
  const cards: TestimonialCard[] = stories.items
    .filter((s) => s.data.summary.trim())
    .map((s) => {
      const photo = s.data.heroMediaId ? s.media[s.data.heroMediaId] : undefined;
      return {
        id: s.id,
        quote: s.data.summary,
        who: s.data.subjectDescription || s.data.title,
        programme: s.data.programmeId ? (names.get(s.data.programmeId) ?? null) : null,
        photo: photo && photo.kind === "image" ? photo.url : null,
        sample: s.isDemo,
      };
    });
  return { cards, allSample: cards.length > 0 && cards.every((c) => c.sample), unavailable: stories.unavailable || programmes.unavailable };
}

function lede(allSample: boolean) {
  return allSample
    ? "Students, teachers, parents and partners will share their experience here. These cards are samples until they do."
    : "Students, teachers, parents and partners on what CREATE Hub Ghana has meant to them.";
}

/** The testimonials band above every page footer (layout-level). Renders nothing when there are none. */
export async function Testimonials() {
  const { cards, allSample } = await loadTestimonials();
  if (!cards.length) return null;
  return (
    <section className="tm" aria-labelledby="tm-title">
      <Marquee
        cards={cards}
        head={
          <div>
            <p className="tm-kicker">Testimonials</p>
            <h2 id="tm-title" className="tm-h">
              In their own words
            </h2>
            <p className="tm-lede">{lede(allSample)}</p>
          </div>
        }
      />
    </section>
  );
}

/**
 * The same testimonials as a still grid, for the Impact page. It uses that page's section
 * styles (it must sit inside IvPage). While it is on the page the footer band hides itself
 * (see .tm-wall in testimonials.css), so they don't show twice.
 */
export function TestimonialWall({ cards, allSample, id = "testimonials" }: { cards: TestimonialCard[]; allSample: boolean; id?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="section iv-band tm-wall">
      <div className="wrap">
        <p className="kicker">Testimonials</p>
        <div className="split">
          <h2 id={`${id}-title`} className="iv-h2">
            In their own words
          </h2>
          <p className="iv-sub">{lede(allSample)} We only publish a testimonial once the person has given their recorded consent.</p>
        </div>
        {cards.length ? (
          <ul className="tm-grid">
            {cards.map((c) => (
              <TestimonialItem key={c.id} c={c} />
            ))}
          </ul>
        ) : (
          <p className="tm-empty">Testimonials will appear here once the people in them agree to share them.</p>
        )}
      </div>
    </section>
  );
}
