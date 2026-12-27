import { cx } from "./cx";

/**
 * The network's icon vocabulary (docs/DESIGN.md section 1):
 * filled = confirmed or live, hollow = not yet confirmed.
 */
export function NodeMark({
  variant = "filled",
  className,
}: {
  variant?: "filled" | "hollow";
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      className={cx("inline-block size-[0.75em] shrink-0", className)}
    >
      {variant === "filled" ? (
        <circle cx="6" cy="6" r="5" fill="currentColor" />
      ) : (
        <circle
          cx="6"
          cy="6"
          r="4.25"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      )}
    </svg>
  );
}
