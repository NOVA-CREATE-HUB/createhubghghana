import "server-only";
import type { RichText, Section } from "@create/contract";
import { richTextToPlain } from "@create/contract";
import { getContent } from "@/lib/public-api";

/** A CMS `page` by slug, for routes with a bespoke layout (About, Contact…). */
export async function getPage(slug: string) {
  return getContent("page", slug);
}

/** Finds a section by id, or by a heading that matches. */
export function findSection<K extends Section["kind"]>(
  sections: Section[],
  kind: K,
  id: string,
  heading?: RegExp,
): Extract<Section, { kind: K }> | undefined {
  return sections.find(
    (s): s is Extract<Section, { kind: K }> =>
      s.kind === kind && (s.id === id || (!!heading && "heading" in s && heading.test(s.heading ?? ""))),
  );
}

export function plain(rt: RichText | undefined): string {
  return rt ? richTextToPlain(rt) : "";
}

/** List items of the first list block, as plain strings. */
export function listItems(rt: RichText | undefined): string[] {
  const list = rt?.find((b) => b.type === "list");
  return list && list.type === "list" ? list.items.map((i) => i.map((n) => n.text).join("")) : [];
}
