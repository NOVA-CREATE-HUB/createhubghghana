import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Ga_Maamli, Geist } from "next/font/google";
import "./globals.css";

// Display: Barlow Condensed, a condensed grotesque that echoes the logo wordmark.
const barlow = Barlow_Condensed({
  weight: ["500", "600", "700", "800"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-barlow",
  display: "swap",
});

// Body and UI: Geist.
const geist = Geist({
  subsets: ["latin", "latin-ext"],
  variable: "--font-geist",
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
      className={`${barlow.variable} ${geist.variable} ${gaMaamli.variable}`}
    >
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
