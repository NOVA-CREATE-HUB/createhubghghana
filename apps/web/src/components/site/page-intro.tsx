import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { DemoBadge } from "@/components/ui/demo-badge";
import { cx } from "@/components/ui/cx";

/**
 * The top of an inner page: h1, a lead sentence and optional extras.
 * `night` gives the page a deep-indigo masthead with a teal rule; use it on
 * pages whose first job is to orient (Get involved, Impact), not everywhere.
 */
export function PageIntro({
  title,
  lead,
  tone = "paper",
  isDemo = false,
  before,
  children,
  className,
}: {
  title: ReactNode;
  lead?: ReactNode;
  tone?: "paper" | "night";
  isDemo?: boolean;
  /** Above the heading, e.g. a back link. */
  before?: ReactNode;
  /** Below the lead, e.g. jump links. */
  children?: ReactNode;
  className?: string;
}) {
  const night = tone === "night";
  return (
    <div className={cx(night ? "on-night border-b-[6px] border-teal bg-night text-paper" : "border-b border-line", className)}>
      <Container className="flex flex-col gap-(--space-m) py-(--space-xl) lg:py-(--space-2xl)">
        {before}
        {isDemo ? <DemoBadge className="self-start" /> : null}
        <h1 className="max-w-[22ch] font-display text-[clamp(2.125rem,1.6rem+1.8vw,2.875rem)] leading-[1.02] font-semibold">{title}</h1>
        {lead ? (
          <p className={cx("max-w-(--measure-lead) text-step-1 leading-[1.45]", night ? "text-on-night-muted" : "text-muted")}>
            {lead}
          </p>
        ) : null}
        {children}
      </Container>
    </div>
  );
}
