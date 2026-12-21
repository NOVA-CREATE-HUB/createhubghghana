import Link from "next/link";
import { DemoBadge } from "@/components/ui/demo-badge";
import type { Item } from "@/lib/public-api";
import { Arrow, PHOTO } from "./impact-v6/parts";

/** Design photos for stories that have no image in the CMS yet. Decorative, so no alt text. */
const FALLBACK = ["classroom-laptop", "strip-students", "stemeep-circuit"];

function StoryImage({ s, i }: { s: Item<"story">; i: number }) {
  const media = s.data.heroMediaId ? s.media[s.data.heroMediaId] : null;
  if (media && media.kind === "image") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={media.url} alt={media.alt} loading="lazy" />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`${PHOTO}/${FALLBACK[i % FALLBACK.length]}-sm.webp`} alt="" loading="lazy" />;
}

/**
 * Stories as cards in the v6 design (one story gets a wide card). Must sit inside the v6 page wrapper
 * (impact-v6 IvPage), which supplies the styles.
 */
export function StorySpreads({ stories }: { stories: Item<"story">[] }) {
  return (
    <ul className={`iv-stories${stories.length === 1 ? " one" : ""}`}>
      {stories.map((s, i) => (
        <li key={s.id} className="iv-story">
          <figure>
            <StoryImage s={s} i={i} />
          </figure>
          <div className="iv-story-body">
            {s.isDemo || s.data.consentObtained ? (
              <div className="iv-badges" style={{ marginBottom: 0 }}>
                {s.isDemo ? <DemoBadge /> : null}
                {s.data.consentObtained ? <span className="iv-consent">Shared with consent</span> : null}
              </div>
            ) : null}
            <h3>
              <Link href={`/stories/${s.slug}`}>{s.data.title}</Link>
            </h3>
            {s.data.subjectDescription ? <p className="who">{s.data.subjectDescription}</p> : null}
            <p>{s.data.summary}</p>
            <div className="card-foot" aria-hidden="true">
              <span>Read the story</span>
              <span className="arrow-btn">
                <Arrow />
              </span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
