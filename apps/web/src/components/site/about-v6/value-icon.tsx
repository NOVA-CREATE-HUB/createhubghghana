/** A line icon for one of our values, matched on its name; unknown values get a plain node. */
const PATHS: [RegExp, string[]][] = [
  [/africa/i, ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", "M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"]],
  [/innovat/i, ["M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z"]],
  [/empower/i, ["M4 20 10 14l4 4 6-8", "M15 10h5v5"]],
  [/sustain/i, ["M5 19c0-8 5-13 15-14-1 10-6 15-14 15", "M5 19c3-4 6-6 9-8"]],
];
const NODE = ["M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z"];

export function ValueIcon({ name }: Readonly<{ name: string }>) {
  const paths = PATHS.find(([re]) => re.test(name))?.[1] ?? NODE;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
