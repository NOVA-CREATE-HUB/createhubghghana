import { listContent } from "@/lib/public-api";
import { shortNameOf } from "@/components/site/view";
import { Marquee, type TestimonialCard } from "./marquee";
import "./testimonials.css";

/**
 * The testimonials band above every page footer (layout-level). A testimonial is a published
 * story from the CMS: its summary is the quote and its subject description says who said it.
 * Renders nothing when there are none.
 */
export async function Testimonials() {
  const [stories, programmes] = await Promise.all([
    listContent("story"),
    listContent("programme"),
  ]);
  const names = new Map(
    programmes.items.map((p) => [p.id, shortNameOf(p.data)]),
  );
  const cards: TestimonialCard[] = stories.items
    .filter((s) => s.data.summary.trim())
    .map((s) => {
      const photo = s.data.heroMediaId
        ? s.media[s.data.heroMediaId]
        : undefined;
      return {
        id: s.id,
        quote: s.data.summary,
        who: s.data.subjectDescription || s.data.title,
        programme: s.data.programmeId
          ? (names.get(s.data.programmeId) ?? null)
          : null,
        photo: photo && photo.kind === "image" ? photo.url : null,
        sample: s.isDemo,
      };
    });
  if (!cards.length) return null;
  const allSample = cards.every((c) => c.sample);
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
            <p className="tm-lede">
              {allSample
                ? "Students, teachers, parents and partners will share their experience here. These cards are samples until they do."
                : "Students, teachers, parents and partners on what CREATE Hub Ghana has meant to them."}
            </p>
          </div>
        }
      />
    </section>
  );
}
