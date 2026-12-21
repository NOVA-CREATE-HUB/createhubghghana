import { paragraphs } from "@create/contract";

const GREATER_ACCRA = "Greater Accra";

/** Sample content, all `is_demo = true`, to show features. No invented people, figures or quotes. */

export const TOUR_STOPS = [
  { town: "Bibiani", region: "Western North", lat: 6.463, lng: -2.319 },
  { town: "Kumasi", region: "Ashanti", lat: 6.688, lng: -1.624 },
  { town: "Accra", region: GREATER_ACCRA, lat: 5.603, lng: -0.187 },
  { town: "Tamale", region: "Northern", lat: 9.403, lng: -0.843 },
  { town: "Cape Coast", region: "Central", lat: 5.105, lng: -1.247 },
] as const;

export const EVENTS = [
  {
    slug: "chsset-2027-kumasi-summit",
    programme: "chsset",
    draft: {
      title: "CHSSET summit and exhibition, Kumasi",
      summary: "A sample event showing how tour dates appear. Technology demonstrations, career talks and workshops for SHS students.",
      description: paragraphs("This is sample content. Real tour dates will be published here by the CREATE Hub Ghana team."),
      startsAt: "2027-03-18T09:00:00+00:00",
      endsAt: "2027-03-18T15:00:00+00:00",
      venue: "Venue to be confirmed",
      town: "Kumasi",
      region: "Ashanti",
      capacity: 200,
      registrationOpen: true,
    },
  },
  {
    slug: "stemeep-2027-accra-workshop",
    programme: "stemeep",
    draft: {
      title: "STEMeep robotics and coding workshop, Accra",
      summary: "A sample event showing how workshops appear. Hands-on robotics and coding for JHS students.",
      description: paragraphs("This is sample content. Real workshop dates will be published here by the CREATE Hub Ghana team."),
      startsAt: "2027-05-08T10:00:00+00:00",
      endsAt: "2027-05-08T14:00:00+00:00",
      venue: "Venue to be confirmed",
      town: "Accra",
      region: GREATER_ACCRA,
      capacity: 60,
      registrationOpen: true,
    },
  },
] as const;

const POST_NOTE = "This is sample content. The full article will be published by the CREATE Hub Ghana team.";

export const POSTS = [
  { title: "CHSSET 2026: Recap of Our Biggest Tour Yet", category: "event_highlight" },
  { title: "CREATE Labs: Bridging the Digital Divide", category: "news" },
  { title: "The Case for Pan-African Tech Collaboration", category: "news" },
  { title: "How AI is Transforming Agriculture in Ghana", category: "news" },
].map((p, i) => ({
  ...p,
  daysAgo: (i + 1) * 9,
  summary: `Sample news post. ${POST_NOTE}`,
  body: paragraphs(POST_NOTE),
}));

const COURSE_NOTE = "A course listed on the current site. Course materials will be added by the CREATE Hub Ghana team.";

export const COURSES = [
  { title: "Introduction to Pan-Africanism", coreAreas: ["youth_leadership"] },
  { title: "AI Fundamentals for Africa", coreAreas: ["ai_robotics_coding"] },
  { title: "Financial Literacy 101", coreAreas: ["entrepreneurship_finance"] },
  { title: "Youth Leadership Program", coreAreas: ["youth_leadership"] },
  { title: "Entrepreneurship in Africa", coreAreas: ["entrepreneurship_finance"] },
  { title: "Research Methods", coreAreas: ["innovation_tech_skills"] },
].map((c) => ({ ...c, summary: COURSE_NOTE }));

export const STORY = {
  slug: "how-a-create-club-starts",
  draft: {
    title: "How a CREATE Club starts in a school",
    summary: "A sample story showing how impact stories appear. Real stories are published only with the consent of the people in them.",
    body: paragraphs(
      "This is sample content. Impact stories will be written with students, teachers and schools who agree to share their experience.",
      "Every story in the CMS records whether consent was given before it can be published.",
    ),
    subjectDescription: "Sample story",
    consentObtained: true,
    consentNote: "Sample content: no real person is described.",
  },
} as const;

export const SAMPLE_SUBMISSIONS = [
  {
    type: "contact",
    payload: {
      name: "Sample visitor",
      email: "visitor@example.org",
      phone: "",
      subject: "Sample message",
      message: "This is a sample message showing how contact form messages appear in the inbox.",
      consent: true,
    },
  },
  {
    type: "school_interest",
    payload: {
      schoolName: "Sample Senior High School",
      contactName: "Sample teacher",
      role: "teacher",
      email: "teacher@example.org",
      phone: "+233200000000",
      region: "Western North",
      town: "Bibiani",
      schoolLevel: "shs",
      message: "Sample enquiry about a CHSSET visit.",
      consent: true,
    },
  },
  {
    type: "volunteer",
    payload: {
      fullName: "Sample volunteer",
      email: "volunteer@example.org",
      phone: "",
      region: GREATER_ACCRA,
      occupation: "Software developer",
      areasOfInterest: ["ai_robotics_coding"],
      availability: "weekends",
      skills: "Coding mentorship",
      message: "",
      consent: true,
    },
  },
] as const;
