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

/**
 * Sample testimonials for the band that runs above every page footer. A testimonial is a story:
 * the summary is the quote and the subject description says who said it. No real words or names:
 * each one says it is a placeholder until a real person agrees to share theirs.
 */
const TESTIMONIAL_NOTE = "Sample content: no real person is quoted.";
export const TESTIMONIALS = [
  ["student", "SHS student", "chsset", "A student's own words about a CHSSET summit will appear here, shared with their consent and their guardian's."],
  ["teacher", "Club patron", "stemeep", "A teacher who runs a CREATE Club will describe here what changed for their students, in their own words."],
  ["volunteer", "Volunteer mentor", "chsset", "A volunteer's account of mentoring at a tour stop will go here once they agree to share it."],
  ["parent", "Parent", "stemeep", "A parent will say here what their child brought home from a STEMeep workshop, quoted with permission."],
  ["partner", "Partner organisation", "chsset", "A partner will explain here why they support CREATE Hub Ghana, approved by them before it is published."],
].map(([key, who, programme, quote]) => ({
  slug: `sample-testimonial-${key}`,
  programme,
  draft: {
    title: `Sample testimonial: ${who.toLowerCase()}`,
    summary: quote,
    body: paragraphs("This is sample content. It shows how a testimonial appears in the band above the footer."),
    subjectDescription: who,
    consentObtained: true,
    consentNote: TESTIMONIAL_NOTE,
  },
}));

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
