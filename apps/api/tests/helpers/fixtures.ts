import { paragraphs } from "@create/contract";

export const programmeDraft = (title = "Test programme") => ({
  title,
  summary: "A programme used in tests.",
  description: paragraphs("Description."),
  programmeStatus: "active",
  applicationForm: { enabled: true, formType: "student_application", closedMessage: "" },
});

export const eventDraft = (overrides: Record<string, unknown> = {}) => ({
  title: "Test event",
  summary: "An event used in tests.",
  startsAt: "2030-01-10T09:00:00+00:00",
  registrationOpen: true,
  capacity: 2,
  ...overrides,
});

export const contactForm = (overrides: Record<string, unknown> = {}) => ({
  name: "Ama Test",
  email: "ama@example.org",
  subject: "Hello",
  message: "I would like to know more about your programmes.",
  consent: true,
  ...overrides,
});
