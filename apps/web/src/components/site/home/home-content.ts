/**
 * Home page content, hard-coded until the Public frontend agent swaps it for
 * CMS data. Field names mirror packages/contract (homepage singleton,
 * programme, impact_stat, tour_stop, partner, post) so the swap is a mapping,
 * not a redesign.
 *
 * Source of every fact: docs/CONTENT.md. Anything not confirmed is marked
 * `isDemo` (sample content) or `verified: false` (figure pending
 * verification). Do not add figures, names or quotes that are not in that file.
 */

import type { TourStop } from "../tour-map/types";

export type Audience = "students" | "schools" | "volunteers" | "partners";

export type Pathway = {
  /** Audiences this route serves; partner and volunteer share one route. */
  audiences: Audience[];
  title: string;
  body: string;
  link: { label: string; href: string };
};

export type ProgrammeSummary = {
  slug: string;
  title: string;
  shortName: string;
  summary: string;
  /** Who it is for, in plain words. */
  audienceLabel: string;
  programmeStatus: "active" | "planned";
  isDemo: boolean;
};

export type ImpactStat = {
  id: string;
  title: string;
  value: number;
  suffix: string;
  source: string;
  sourceUrl: string | null;
  verified: boolean;
  verifiedAt: string | null;
};

export type PartnerSummary = {
  id: string;
  title: string;
  tier: "sponsor" | "partner";
  approved: boolean;
};

export type PostSummary = {
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
  isDemo: boolean;
};

export type HomeContent = {
  hero: {
    heading: string;
    subheading: string;
  };
  pathways: Pathway[];
  tour: {
    heading: string;
    intro: string;
    programmeHref: string;
    stops: TourStop[];
  };
  programmes: { heading: string; intro: string; items: ProgrammeSummary[] };
  impact: { heading: string; stats: ImpactStat[]; sourceNote: string };
  news: { heading: string; items: PostSummary[] };
  partners: {
    heading: string;
    intro: string;
    sponsor: PartnerSummary | null;
    items: PartnerSummary[];
  };
};

const CURRENT_SITE = "createhubghana.org home page, read 21 Dec 2026";

export const homeContent: HomeContent = {
  hero: {
    heading: "Career readiness for young Ghanaians, starting in their schools.",
    subheading:
      "CREATE Hub Ghana is a youth nonprofit in Bibiani, Western North. We bring STEM, coding, robotics, enterprise and money skills to junior and senior high schools, with help from volunteers and partners.",
  },

  pathways: [
    {
      audiences: ["students"],
      title: "I'm a student",
      body: "Find a programme for your age and apply to join.",
      link: { label: "I'm a student", href: "/get-involved#students" },
    },
    {
      audiences: ["schools"],
      title: "I represent a school",
      body: "Ask us to bring the CHSSET tour or STEMeep to your school.",
      link: { label: "I represent a school", href: "/get-involved#schools" },
    },
    {
      audiences: ["partners", "volunteers"],
      title: "I want to partner or volunteer",
      body: "Give your time, skills or support to a programme.",
      link: {
        label: "I want to partner or volunteer",
        href: "/get-involved#partners",
      },
    },
  ],

  tour: {
    heading: "Where the tour has been",
    intro:
      "The CREATE High School Summit & Exhibition Tour brings technology demonstrations, career guidance and enterprise workshops to senior high schools. Each gold node on the map is a school visit. The stops below are sample data until the team adds real visits in the CMS.",
    programmeHref: "/programmes/chsset",
    stops: [
      {
        id: "demo-bibiani",
        title: "Bibiani sample stop",
        town: "Bibiani",
        region: "Western North",
        lat: 6.463,
        lng: -2.319,
        visitDate: null,
        studentsReached: null,
        verified: false,
        isDemo: true,
      },
      {
        id: "demo-kumasi",
        title: "Kumasi sample stop",
        town: "Kumasi",
        region: "Ashanti",
        lat: 6.688,
        lng: -1.624,
        visitDate: null,
        studentsReached: null,
        verified: false,
        isDemo: true,
      },
      {
        id: "demo-cape-coast",
        title: "Cape Coast sample stop",
        town: "Cape Coast",
        region: "Central",
        lat: 5.105,
        lng: -1.247,
        visitDate: null,
        studentsReached: null,
        verified: false,
        isDemo: true,
      },
      {
        id: "demo-accra",
        title: "Accra sample stop",
        town: "Accra",
        region: "Greater Accra",
        lat: 5.603,
        lng: -0.187,
        visitDate: null,
        studentsReached: null,
        verified: false,
        isDemo: true,
      },
      {
        id: "demo-tamale",
        title: "Tamale sample stop",
        town: "Tamale",
        region: "Northern",
        lat: 9.403,
        lng: -0.843,
        visitDate: null,
        studentsReached: null,
        verified: false,
        isDemo: true,
      },
    ],
  },

  programmes: {
    heading: "Programmes",
    intro:
      "Each programme is built for a different stage, from junior high school to young adults. CREATE Labs is still being planned.",
    items: [
      {
        slug: "chsset",
        title: "CREATE High School Summit & Exhibition Tour",
        shortName: "CHSSET",
        summary:
          "Immersive STEM exhibitions and summits that travel to Ghana's high schools.",
        audienceLabel: "Senior high schools",
        programmeStatus: "active",
        isDemo: false,
      },
      {
        slug: "stemeep",
        title: "STEM Empowerment Project",
        shortName: "STEMeep",
        summary:
          "Hands-on STEM for junior high students, from robotics to coding, linked to what they learn in class.",
        audienceLabel: "Junior high schools",
        programmeStatus: "active",
        isDemo: false,
      },
      {
        slug: "rau-pam",
        title: "Real African Union: Pan-African Mandate",
        shortName: "RAU-PAM",
        summary:
          "Pan-African leadership through debates, cultural exchange and community action.",
        audienceLabel: "Young Africans",
        programmeStatus: "active",
        isDemo: false,
      },
      {
        slug: "ghana-investment-tour",
        title: "Ghana Investment Tour",
        shortName: "Investment Tour",
        summary:
          "Investment and financial-literacy education: how markets, savings and enterprise work in Ghana.",
        audienceLabel: "Students",
        programmeStatus: "active",
        isDemo: true,
      },
      {
        slug: "create-labs",
        title: "CREATE Innovation Labs",
        shortName: "CREATE Labs",
        summary:
          "Planned community labs where young people will train with drones, IoT devices and AI tools, with routes into work.",
        audienceLabel: "Communities",
        programmeStatus: "planned",
        isDemo: false,
      },
    ],
  },

  impact: {
    heading: "What we have done so far",
    sourceNote:
      "These are the figures on our current website. We are checking them against school records and will mark each one verified when it is confirmed.",
    stats: [
      {
        id: "students",
        title: "students empowered",
        value: 800,
        suffix: "+",
        source: CURRENT_SITE,
        sourceUrl: "https://www.createhubghana.org/",
        verified: false,
        verifiedAt: null,
      },
      {
        id: "schools",
        title: "schools reached",
        value: 3,
        suffix: "+",
        source: CURRENT_SITE,
        sourceUrl: "https://www.createhubghana.org/",
        verified: false,
        verifiedAt: null,
      },
      {
        id: "communities",
        title: "communities impacted",
        value: 3,
        suffix: "+",
        source: CURRENT_SITE,
        sourceUrl: "https://www.createhubghana.org/",
        verified: false,
        verifiedAt: null,
      },
      {
        id: "clubs",
        title: "CREATE Club launched",
        value: 1,
        suffix: "",
        source: CURRENT_SITE,
        sourceUrl: "https://www.createhubghana.org/",
        verified: false,
        verifiedAt: null,
      },
    ],
  },

  news: {
    heading: "News",
    items: [
      {
        slug: "chsset-2026-recap",
        title: "CHSSET 2026: Recap of Our Biggest Tour Yet",
        summary:
          "A look back at this year's high school summit and exhibition tour.",
        publishedAt: "2026-11-28",
        isDemo: true,
      },
      {
        slug: "create-labs-digital-divide",
        title: "CREATE Labs: Bridging the Digital Divide",
        summary: "Why we are planning community innovation labs.",
        publishedAt: "2026-10-14",
        isDemo: true,
      },
      {
        slug: "ai-agriculture-ghana",
        title: "How AI is Transforming Agriculture in Ghana",
        summary: "An explainer on AI tools in Ghanaian farming.",
        publishedAt: "2026-09-02",
        isDemo: true,
      },
    ],
  },

  partners: {
    heading: "Listed partners",
    intro:
      "Organisations named on our current website. We are confirming with each one before we show their logo.",
    sponsor: null,
    items: [
      "Absa",
      "Access Bank",
      "COD",
      "Cyprep",
      "ESA",
      "Firefly",
      "GCTU",
      "GET",
      "IoT Network Hub",
      "Konov",
      "Reset Global People",
      "Soko",
      "Stemaide",
      "Such As I Have",
      "XploreBot",
    ].map((title) => ({
      id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title,
      tier: "partner" as const,
      approved: false,
    })),
  },
};
