import Link from "next/link";
import type { ReactNode } from "react";
import type { Block, Inline, RichText as RichTextValue } from "@create/contract";
import { cx } from "./cx";

/**
 * Renders the contract's constrained rich text. Every node maps to a React
 * element, so editor text can never inject markup.
 */
function InlineNode({ node }: { node: Inline }) {
  let content: ReactNode = node.text;
  if (node.italic) content = <em>{content}</em>;
  if (node.bold) content = <strong className="font-bold">{content}</strong>;
  if (!node.href) return content;
  if (node.href.startsWith("/") || node.href.startsWith("#")) {
    return (
      <Link className="link" href={node.href}>
        {content}
      </Link>
    );
  }
  return (
    <a className="link" href={node.href} rel={node.href.startsWith("https://") ? "noopener" : undefined}>
      {content}
    </a>
  );
}

function Inlines({ nodes }: { nodes: Inline[] }) {
  return nodes.map((n, i) => <InlineNode key={i} node={n} />);
}

function BlockNode({ block, headingOffset }: { block: Block; headingOffset: 0 | 1 }) {
  switch (block.type) {
    case "heading": {
      const level = Math.min(block.level + headingOffset, 4) as 2 | 3 | 4;
      const H = `h${level}` as const;
      return (
        <H className={cx("font-display font-bold", level === 2 ? "mt-(--space-m) text-step-2" : "mt-(--space-s) text-step-1")}>
          <Inlines nodes={block.content} />
        </H>
      );
    }
    case "list": {
      const L = block.style === "number" ? "ol" : "ul";
      return (
        <L className={cx("flex flex-col gap-1.5 pl-6", block.style === "number" ? "list-decimal" : "list-[square] marker:text-teal")}>
          {block.items.map((item, i) => (
            <li key={i} className="pl-1">
              <Inlines nodes={item} />
            </li>
          ))}
        </L>
      );
    }
    case "quote":
      return (
        <blockquote className="border-l-4 border-sika pl-(--space-s) font-display text-step-2 leading-snug">
          <Inlines nodes={block.content} />
        </blockquote>
      );
    default:
      return (
        <p>
          <Inlines nodes={block.content} />
        </p>
      );
  }
}

export function RichText({
  value,
  className,
  headingOffset = 0,
}: {
  value: RichTextValue | null | undefined;
  className?: string;
  /** 1 when the text sits under an h2, so its "##" headings become h3. */
  headingOffset?: 0 | 1;
}) {
  if (!value?.length) return null;
  return (
    <div className={cx("flex max-w-(--measure) flex-col gap-(--space-s)", className)}>
      {value.map((block, i) => (
        <BlockNode key={i} block={block} headingOffset={headingOffset} />
      ))}
    </div>
  );
}
