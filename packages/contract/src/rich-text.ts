import { z } from "zod";
import { isSafeHref } from "./primitives";

/**
 * Rich text is stored as a small, constrained block tree, never as HTML.
 * Renderers map each node to a React element, so editor input can't inject markup.
 *
 * The CMS can edit it as "markdown-lite" text with `markdownToRichText` /
 * `richTextToMarkdown`: `## heading`, `### subheading`, `- bullet`, `1. numbered`,
 * `> quote`, `**bold**`, `*italic*`, `[label](https://…)`, blank line = new paragraph.
 */

export const inlineSchema = z.object({
  text: z.string().max(5000),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  href: z.string().max(2000).refine(isSafeHref, "Unsafe link").optional(),
});
export type Inline = z.infer<typeof inlineSchema>;

const inlines = z.array(inlineSchema).max(200);

export const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), content: inlines }),
  z.object({ type: z.literal("heading"), level: z.union([z.literal(2), z.literal(3)]), content: inlines }),
  z.object({
    type: z.literal("list"),
    style: z.enum(["bullet", "number"]),
    items: z.array(inlines).max(100),
  }),
  z.object({ type: z.literal("quote"), content: inlines }),
]);
export type Block = z.infer<typeof blockSchema>;

export const richTextSchema = z.array(blockSchema).max(300).default([]);
export type RichText = z.infer<typeof richTextSchema>;

interface Token {
  node: Inline;
  end: number;
}

function readBold(src: string, i: number): Token | null {
  if (!src.startsWith("**", i)) return null;
  const close = src.indexOf("**", i + 2);
  if (close <= i + 2) return null;
  return { node: { text: src.slice(i + 2, close), bold: true }, end: close + 2 };
}

function readItalic(src: string, i: number): Token | null {
  const marker = src[i];
  if (marker !== "*" && marker !== "_") return null;
  const close = src.indexOf(marker, i + 1);
  if (close <= i + 1 || src[i + 1] === " ") return null;
  return { node: { text: src.slice(i + 1, close), italic: true }, end: close + 1 };
}

function readLink(src: string, i: number): Token | null {
  if (src[i] !== "[") return null;
  const labelEnd = src.indexOf("](", i + 1);
  if (labelEnd <= i + 1) return null;
  const hrefEnd = src.indexOf(")", labelEnd + 2);
  if (hrefEnd <= labelEnd + 2) return null;
  const label = src.slice(i + 1, labelEnd);
  const href = src.slice(labelEnd + 2, hrefEnd);
  if (/\s/.test(href) || !isSafeHref(href)) return { node: { text: label }, end: hrefEnd + 1 };
  return { node: { text: label, href }, end: hrefEnd + 1 };
}

/** Parses `**bold**`, `*italic*`/`_italic_` and `[label](href)`; everything else is plain text. */
export function parseInline(source: string): Inline[] {
  const out: Inline[] = [];
  let plain = "";
  let i = 0;
  while (i < source.length) {
    const token = readBold(source, i) ?? readLink(source, i) ?? readItalic(source, i);
    if (token) {
      if (plain) out.push({ text: plain });
      plain = "";
      out.push(token.node);
      i = token.end;
    } else {
      plain += source[i];
      i++;
    }
  }
  if (plain) out.push({ text: plain });
  return out.filter((node) => node.text.length > 0);
}

const BULLET = /^[-*]\s+/;
const NUMBERED = /^\d+[.)]\s+/;

function chunkToBlock(chunk: string): Block {
  const lines = chunk.split("\n").map((l) => l.trim());
  const joined = lines.join(" ");
  if (chunk.startsWith("### ")) return { type: "heading", level: 3, content: parseInline(joined.slice(4)) };
  if (chunk.startsWith("## ")) return { type: "heading", level: 2, content: parseInline(joined.slice(3)) };
  if (chunk.startsWith("# ")) return { type: "heading", level: 2, content: parseInline(joined.slice(2)) };
  if (lines.every((l) => BULLET.test(l))) {
    return { type: "list", style: "bullet", items: lines.map((l) => parseInline(l.replace(BULLET, ""))) };
  }
  if (lines.every((l) => NUMBERED.test(l))) {
    return { type: "list", style: "number", items: lines.map((l) => parseInline(l.replace(NUMBERED, ""))) };
  }
  if (lines.every((l) => l.startsWith(">"))) {
    return { type: "quote", content: parseInline(lines.map((l) => l.slice(1).trim()).join(" ")) };
  }
  return { type: "paragraph", content: parseInline(joined) };
}

export function markdownToRichText(markdown: string): RichText {
  return markdown
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((c) => c.trim())
    .filter(Boolean)
    .map(chunkToBlock);
}

function inlineToMarkdown(nodes: Inline[]): string {
  return nodes
    .map((n) => {
      let t = n.text;
      if (n.bold) t = `**${t}**`;
      if (n.italic) t = `*${t}*`;
      if (n.href) t = `[${t}](${n.href})`;
      return t;
    })
    .join("");
}

export function richTextToMarkdown(blocks: RichText): string {
  return blocks
    .map((b) => {
      switch (b.type) {
        case "heading":
          return `${b.level === 2 ? "##" : "###"} ${inlineToMarkdown(b.content)}`;
        case "list":
          return b.items
            .map((item, i) => {
              const marker = b.style === "bullet" ? "-" : String(i + 1) + ".";
              return `${marker} ${inlineToMarkdown(item)}`;
            })
            .join("\n");
        case "quote":
          return `> ${inlineToMarkdown(b.content)}`;
        default:
          return inlineToMarkdown(b.content);
      }
    })
    .join("\n\n");
}

/** Plain text for excerpts, meta descriptions and search. */
export function richTextToPlain(blocks: RichText): string {
  const inline = (nodes: Inline[]) => nodes.map((n) => n.text).join("");
  return blocks
    .map((b) => (b.type === "list" ? b.items.map(inline).join(" ") : inline(b.content)))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Convenience for seeding and tests: plain paragraphs, one per string. */
export function paragraphs(...texts: string[]): RichText {
  return texts.map((t) => ({ type: "paragraph" as const, content: [{ text: t }] }));
}
