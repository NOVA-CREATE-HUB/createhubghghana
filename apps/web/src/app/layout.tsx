import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Ga_Maamli, Ojuju } from "next/font/google";
import "./globals.css";

// Display: Ojuju, a variable Afro-grotesque by Chisaokwu Joboson.
const ojuju = Ojuju({
  subsets: ["latin", "latin-ext"],
  variable: "--font-ojuju",
  display: "swap",
});

// Body and UI: Atkinson Hyperlegible Next, designed for low-vision readers.
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin", "latin-ext"],
  variable: "--font-atkinson",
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
      className={`${ojuju.variable} ${atkinson.variable} ${gaMaamli.variable}`}
    >
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
