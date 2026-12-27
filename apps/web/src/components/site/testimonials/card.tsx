/** One testimonial: shared by the scrolling band and the Impact page's grid. */
export type TestimonialCard = {
  id: string;
  quote: string;
  who: string;
  programme: string | null;
  photo: string | null;
  sample: boolean;
};

export function TestimonialItem({ c, pad = false }: { c: TestimonialCard; pad?: boolean }) {
  return (
    <li className={pad ? "tm-card tm-pad" : "tm-card"} aria-hidden={pad || undefined} inert={pad || undefined}>
      {c.sample ? <span className="tm-sample">Sample content</span> : null}
      <blockquote className="tm-quote">
        <p>{c.quote}</p>
      </blockquote>
      <div className="tm-foot">
        <span className="tm-avatar" aria-hidden="true">
          {c.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.photo} alt="" />
          ) : (
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="9" r="4" />
              <path d="M4 21c1.2-4.2 4.3-6.3 8-6.3s6.8 2.1 8 6.3" />
            </svg>
          )}
        </span>
        <p className="tm-who">{c.who}</p>
        {c.programme ? <span className="tm-prog">{c.programme}</span> : null}
      </div>
    </li>
  );
}
