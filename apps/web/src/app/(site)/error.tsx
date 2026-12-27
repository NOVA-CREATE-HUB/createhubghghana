"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Container } from "@/components/ui/container";
import { NodeMark } from "@/components/ui/node-mark";

/**
 * Shown when a page's content could not be loaded, usually because the API on
 * Render's free plan is asleep and takes up to a minute to wake. It retries on
 * its own (about 80 seconds in all) so the visitor never has to reload, then
 * offers a button.
 *
 * The attempt count lives at module level because Next may remount this
 * boundary after each failed retry.
 */
const DELAYS_MS = [2000, 3000, 4000, 5000, 6000, 8000, 10000, 10000, 10000, 10000, 12000];
const FRESH_AFTER_MS = 2 * 60 * 1000;

const tracker = { attempts: 0, path: "", at: 0 };

/** Attempts made so far for this page, starting over for a new page or after a long gap. */
function attemptsSoFar(path: string): number {
  if (path !== tracker.path || Date.now() - tracker.at > FRESH_AFTER_MS) {
    tracker.path = path;
    tracker.attempts = 0;
  }
  return tracker.attempts;
}

function countAttempt(reset = false): void {
  tracker.attempts = reset ? 0 : tracker.attempts + 1;
  tracker.at = Date.now();
}

export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  const pathname = usePathname();
  const [givenUp, setGivenUp] = useState(false);

  useEffect(() => {
    console.error(error);
    const done = attemptsSoFar(pathname);
    const giveUp = done >= DELAYS_MS.length;
    const timer = setTimeout(
      () => {
        if (giveUp) {
          setGivenUp(true);
          return;
        }
        countAttempt();
        retry();
      },
      giveUp ? 0 : DELAYS_MS[done],
    );
    return () => clearTimeout(timer);
  }, [error, retry, pathname]);

  const tryAgain = () => {
    countAttempt(true);
    setGivenUp(false);
    retry();
  };

  return (
    <Container className="py-(--space-section)">
      <div role="status" aria-live="polite" className="flex max-w-(--measure-lead) flex-col gap-(--space-m)">
        {givenUp ? (
          <>
            <p className="flex items-center gap-2 font-semibold text-muted">
              <NodeMark variant="hollow" /> Still loading
            </p>
            <h1 className="font-display text-step-3 font-extrabold tracking-[-0.02em]">This is taking longer than usual</h1>
            <p className="text-step-1 text-muted">
              We can&apos;t reach our content right now. Please try again, or email{" "}
              <a className="link" href="mailto:info@createhubghana.org">
                info@createhubghana.org
              </a>
              .
            </p>
            <button type="button" className="btn btn-solid self-start" onClick={tryAgain}>
              <span className="bl">Try again</span>
            </button>
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              className="size-8 animate-spin rounded-full border-[3px] border-line border-t-teal-ink motion-reduce:animate-none"
            />
            <h1 className="font-display text-step-3 font-extrabold tracking-[-0.02em]">Loading the latest content</h1>
            <p className="text-step-1 text-muted">Our server is starting up. This page will appear by itself in a moment.</p>
          </>
        )}
      </div>
    </Container>
  );
}
