/** First focusable element on every public page. */
export function SkipLink({ href = "#main" }: { href?: string }) {
  return (
    <a
      href={href}
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-night focus:px-4 focus:py-3 focus:font-semibold focus:text-paper focus:[--focus-color:var(--color-sika)]"
    >
      Skip to main content
    </a>
  );
}
