import { NodeMark } from "./node-mark";
import { cx } from "./cx";

type Props = {
  verified?: boolean;
  /** Where the figure comes from, shown after the marker. */
  source?: string;
  /** ISO date the figure was verified. */
  verifiedAt?: string | null;
  className?: string;
};

/**
 * Status of a statistic. Unverified figures say so plainly; verified ones
 * carry a filled node and the date.
 */
export function PendingVerification({
  verified = false,
  source,
  verifiedAt,
  className,
}: Props) {
  if (verified) {
    return (
      <span
        className={cx(
          "inline-flex items-center gap-1.5 rounded-mark bg-lagoon px-2 py-0.5 font-body text-step--1 leading-snug font-semibold text-teal-ink",
          className,
        )}
      >
        <NodeMark />
        Verified
        {verifiedAt ? (
          <span className="font-normal">
            {" "}
            {new Date(verifiedAt).toLocaleDateString("en-GB", {
              month: "short",
              year: "numeric",
            })}
          </span>
        ) : null}
        {source ? <span className="font-normal">. Source: {source}</span> : null}
      </span>
    );
  }
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 font-body text-step--1 leading-snug font-semibold text-muted",
        className,
      )}
    >
      <NodeMark variant="hollow" />
      Figure pending verification
      {source ? <span className="font-normal">. Source: {source}</span> : null}
    </span>
  );
}
