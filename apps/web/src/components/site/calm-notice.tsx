import type { ReactNode } from "react";
import { NodeMark } from "@/components/ui/node-mark";
import { cx } from "@/components/ui/cx";

/**
 * Shown when the content service cannot be reached and there is no earlier
 * copy to show. Calm and specific: what happened and what to do instead.
 */
export function CalmNotice({ what = "this section", className }: { what?: string; className?: string }) {
  return (
    <div role="status" className={cx("flex max-w-(--measure) items-start gap-3 border-l-4 border-sika bg-surface p-(--space-m)", className)}>
      <NodeMark variant="hollow" className="mt-[0.4em]" />
      <p>
        We can&apos;t load {what} right now. Please try again in a minute, or email{" "}
        <a className="link" href="mailto:info@createhubghana.org">
          info@createhubghana.org
        </a>
        .
      </p>
    </div>
  );
}

/** One sentence saying what will appear here, with a hollow node. */
export function EmptyState({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cx("flex max-w-(--measure) items-start gap-2.5 text-muted", className)}>
      <NodeMark variant="hollow" className="mt-[0.45em] text-night" />
      <span>{children}</span>
    </p>
  );
}
