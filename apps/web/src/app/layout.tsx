import type { Metadata, Viewport } from "next";
import { Ga_Maamli, Hind, Montserrat } from "next/font/google";
import "./globals.css";

// Headings: Hind. Only 500 and 700 are loaded, so the 600 used across the CSS renders as Hind Bold.
const heading = Hind({
  weight: ["500", "700"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-heading",
  display: "swap",
});

// Body and UI: Montserrat.
const text = Montserrat({
  subsets: ["latin", "latin-ext"],
  variable: "--font-text",
  display: "swap",
});

// One poster moment only (see docs/DESIGN.md section 3).
const gaMaamli = Ga_Maamli({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-ga-maamli",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "CREATE Hub Ghana: career readiness for young Ghanaians",
    template: "%s | CREATE Hub Ghana",
  },
  description:
    "CREATE Hub Ghana is a youth nonprofit in Bibiani, Western North. We bring STEM, coding, robotics, enterprise and money skills to junior and senior high schools.",
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = {
  themeColor: "#161138",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-GH"
      className={`${heading.variable} ${text.variable} ${gaMaamli.variable}`}
    >
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
