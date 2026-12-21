import type { Block, Inline, RichText } from "@create/contract";
import { isSafeHref } from "@create/contract";

/**
 * Converts between TipTap's document JSON and the contract's rich text blocks.
 * The editor's schema already only allows these node types; anything else
 * (nested lists, several paragraphs in a quote) is flattened here, so the
 * stored value always matches `richTextSchema`.
 */

export type PMMark = { type: string; attrs?: Record<string, unknown> };
export type PMNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: PMNode[];
  text?: string;
  marks?: PMMark[];
};

function inlineFromText(node: PMNode): Inline | null {
  if (node.type === "hardBreak") return { text: " " };
  if (node.type !== "text" || !node.text) return null;
  const inline: Inline = { text: node.text };
  for (const mark of node.marks ?? []) {
    if (mark.type === "bold") inline.bold = true;
    if (mark.type === "italic") inline.italic = true;
    const href = mark.attrs?.href;
    if (mark.type === "link" && typeof href === "string" && isSafeHref(href)) inline.href = href;
  }
  return inline;
}

function sameMarks(a: Inline, b: Inline) {
  return a.bold === b.bold && a.italic === b.italic && a.href === b.href;
}

/** Inline nodes of a block, with neighbouring runs of identical formatting merged. */
function inlinesOf(node: PMNode | undefined): Inline[] {
  const out: Inline[] = [];
  for (const child of node?.content ?? []) {
    const inline = inlineFromText(child);
    if (!inline) continue;
    const last = out.at(-1);
    if (last && sameMarks(last, inline)) last.text += inline.text;
    else out.push(inline);
  }
  return out;
}

function paragraphsOf(node: PMNode): PMNode[] {
  return (node.content ?? []).filter((c) => c.type === "paragraph" || c.type === "heading");
}

/** Every list item becomes one line; nested lists are flattened in order. */
function listItems(list: PMNode): Inline[][] {
  const items: Inline[][] = [];
  for (const item of list.content ?? []) {
    for (const child of item.content ?? []) {
      if (child.type === "bulletList" || child.type === "orderedList") items.push(...listItems(child));
      else {
        const inlines = inlinesOf(child);
        if (inlines.length) items.push(inlines);
      }
    }
  }
  return items;
}

function joinInlines(groups: Inline[][]): Inline[] {
  const out: Inline[] = [];
  groups.forEach((group, i) => {
    if (i > 0) out.push({ text: " " });
    out.push(...group);
  });
  return out;
}

function blockFrom(node: PMNode): Block | null {
  switch (node.type) {
    case "heading": {
      const content = inlinesOf(node);
      if (!content.length) return null;
      return { type: "heading", level: Number(node.attrs?.level) === 3 ? 3 : 2, content };
    }
    case "bulletList":
    case "orderedList": {
      const items = listItems(node);
      if (!items.length) return null;
      return { type: "list", style: node.type === "bulletList" ? "bullet" : "number", items };
    }
    case "blockquote": {
      const content = joinInlines(paragraphsOf(node).map(inlinesOf).filter((g) => g.length));
      return content.length ? { type: "quote", content } : null;
    }
    case "paragraph": {
      const content = inlinesOf(node);
      return content.length ? { type: "paragraph", content } : null;
    }
    default:
      return null;
  }
}

export function docToRichText(doc: PMNode): RichText {
  return (doc.content ?? []).map(blockFrom).filter((b): b is Block => b !== null);
}

function textNode(inline: Inline): PMNode {
  const marks: PMMark[] = [];
  if (inline.bold) marks.push({ type: "bold" });
  if (inline.italic) marks.push({ type: "italic" });
  if (inline.href) marks.push({ type: "link", attrs: { href: inline.href } });
  return marks.length ? { type: "text", text: inline.text, marks } : { type: "text", text: inline.text };
}

function inlineContent(inlines: Inline[]): PMNode[] | undefined {
  const nodes = inlines.filter((i) => i.text.length > 0).map(textNode);
  return nodes.length ? nodes : undefined;
}

function nodeFrom(block: Block): PMNode {
  switch (block.type) {
    case "heading":
      return { type: "heading", attrs: { level: block.level }, content: inlineContent(block.content) };
    case "list":
      return {
        type: block.style === "bullet" ? "bulletList" : "orderedList",
        content: block.items.map((item) => ({
          type: "listItem",
          content: [{ type: "paragraph", content: inlineContent(item) }],
        })),
      };
    case "quote":
      return { type: "blockquote", content: [{ type: "paragraph", content: inlineContent(block.content) }] };
    default:
      return { type: "paragraph", content: inlineContent(block.content) };
  }
}

export function richTextToDoc(value: RichText | undefined | null): PMNode {
  const blocks = Array.isArray(value) ? value : [];
  return { type: "doc", content: blocks.length ? blocks.map(nodeFrom) : [{ type: "paragraph" }] };
}
