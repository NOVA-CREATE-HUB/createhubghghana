import { NodeMark } from "./node-mark";
import { cx } from "./cx";

/**
 * Marks demo items, as the brief requires. A dashed outline reads as
 * "draft"; the hollow node means "not yet confirmed".
 */
export function DemoBadge({
  className,
  label = "Sample content",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-mark border border-dashed border-night bg-surface px-2 py-0.5 font-body text-step--1 leading-snug font-semibold text-night",
        className,
      )}
    >
      <NodeMark variant="hollow" />
      {label}
    </span>
  );
}
