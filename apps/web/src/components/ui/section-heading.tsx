import type { ReactNode } from "react";
import { cx } from "./cx";

type Props = {
  id?: string;
  /** Heading level; visual size is set by `size`, not by level. */
  level?: 1 | 2 | 3;
  size?: "page" | "section" | "sub";
  title: ReactNode;
  /** One or two sentences, in the visitor's terms. */
  intro?: ReactNode;
  /** Right-aligned slot on wide screens, e.g. a "See all" link. */
  action?: ReactNode;
  className?: string;
};

const sizes = {
  page: "text-step-4 font-extrabold tracking-[-0.02em]",
  section: "text-step-3 font-bold tracking-[-0.015em]",
  sub: "text-step-2 font-bold",
} as const;

/** A heading with an optional intro. No eyebrow labels, by design. */
export function SectionHeading({
  id,
  level = 2,
  size = "section",
  title,
  intro,
  action,
  className,
}: Props) {
  const H = `h${level}` as const;
  return (
    <div
      className={cx(
        "flex flex-col gap-(--space-s) md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className="flex max-w-[44rem] flex-col gap-(--space-xs)">
        <H id={id} className={cx("font-display max-w-[22ch]", sizes[size])}>
          {title}
        </H>
        {intro ? (
          <p className="max-w-(--measure-lead) text-step-1 leading-[1.45] text-muted">
            {intro}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
