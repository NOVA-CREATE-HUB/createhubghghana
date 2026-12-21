import type { Item } from "@/lib/public-api";

/** One partner: its CMS logo (greyscale until hover), or its name when there is no logo yet. */
function PartnerCell({ p }: { p: Item<"partner"> }) {
  const logo = p.data.logoMediaId ? p.media[p.data.logoMediaId] : null;
  const inner = logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo.url} alt={p.data.title} loading="lazy" />
  ) : (
    <span>{p.data.title}</span>
  );
  return (
    <li className={`pcell${logo ? "" : " pcell-text"}`}>
      {p.data.url ? (
        <a href={p.data.url} rel="noopener" className="iv-plink" aria-label={logo ? undefined : `${p.data.title} website`}>
          {inner}
        </a>
      ) : (
        inner
      )}
    </li>
  );
}

/** The home page partner grid, with the approval note while any partner's approval is unconfirmed. */
export function PartnerGrid({ partners }: { partners: Item<"partner">[] }) {
  return (
    <>
      <ul className="pgrid">
        {partners.map((p) => (
          <PartnerCell key={p.id} p={p} />
        ))}
      </ul>
      {partners.some((p) => !p.data.approved) ? (
        <p className="note">Partners listed on our current website. Each partner’s approval is being confirmed before launch.</p>
      ) : null}
    </>
  );
}
