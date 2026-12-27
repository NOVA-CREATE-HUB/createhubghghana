import { useId } from "react";
import { GHANA_MARK } from "./tour-map/ghana-geo";
import { cx } from "@/components/ui/cx";

/**
 * The logo's Ghana silhouette, its north-to-south fade and a few network
 * lines, drawn small and crisp for the header and footer. Decorative: the
 * organisation name always sits beside it as text.
 */
export function BrandMark({
  className,
  outline = false,
}: {
  className?: string;
  /** Adds a paper outline so the indigo north stays visible on dark surfaces. */
  outline?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const { width, height, path } = GHANA_MARK;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cx("h-10 w-auto shrink-0", className)}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.25" stopColor="var(--color-night)" />
          <stop offset="0.9" stopColor="var(--color-teal)" />
        </linearGradient>
      </defs>
      <path
        d={path}
        fill={`url(#${id}-f)`}
        stroke={outline ? "var(--color-paper)" : undefined}
        strokeWidth={outline ? 2 : undefined}
        strokeLinejoin="round"
      />
      <g stroke="var(--color-paper)" strokeOpacity="0.85" strokeWidth="2.2" strokeLinecap="round">
        <line x1="36" y1="14" x2="22" y2="52" />
        <line x1="22" y1="52" x2="46" y2="72" />
        <line x1="36" y1="14" x2="46" y2="72" />
      </g>
      <g fill="var(--color-paper)">
        <circle cx="36" cy="14" r="4.5" />
        <circle cx="22" cy="52" r="4.5" />
        <circle cx="46" cy="72" r="4.5" />
      </g>
    </svg>
  );
}
