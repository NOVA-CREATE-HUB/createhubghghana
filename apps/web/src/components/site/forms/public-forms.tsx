"use client";

import {
  CORE_AREAS,
  CORE_AREA_LABELS,
  FORM_FIELD_LABELS,
  GHANA_REGIONS,
} from "@create/contract";
import { FCheckbox, FChoices, FormShell, FSelect, FText, FTextarea } from "./form-shell";
import styles from "./forms.module.css";
import type { ReactNode } from "react";

/**
 * The six public forms. Field names and rules come from @create/contract;
 * the copy here is the visitor-facing wording.
 */

const regions = GHANA_REGIONS.map((r) => ({ value: r, label: r }));
const EMAIL_HINT = "We'll only use this to reply to you.";
const PHONE_HINT = "A Ghana number, like 024 123 4567.";
const CONSENT_LABEL = "I agree that CREATE Hub Ghana can store these details and contact me about this request";
const CONSENT_HINT = "We don't share your details with anyone else.";

const labels: Record<string, string> = { ...FORM_FIELD_LABELS, consent: "Consent" };

function Consent() {
  return <FCheckbox name="consent" label={CONSENT_LABEL} hint={CONSENT_HINT} required />;
}

function Row({ children }: { children: ReactNode }) {
  return <div className="grid gap-(--space-m) sm:grid-cols-2">{children}</div>;
}

/** Age question plus guardian details, revealed (by CSS) for under-18s. */
function AgeAndGuardian() {
  return (
    <>
      <FChoices
        name="ageGroup"
        legend="How old are you?"
        required
        columns={2}
        options={[
          { value: "under_18", label: "Under 18" },
          { value: "18_plus", label: "18 or older" },
        ]}
      />
      <div className={`${styles.guardian} flex-col gap-(--space-m) border-l-4 border-sika pl-(--space-m)`}>
        <p className="text-muted">
          Because you are under 18, a parent or guardian needs to agree and give us a way to reach them.
        </p>
        <Row>
          <FText name="guardianName" label="Parent or guardian's full name" autoComplete="off" required />
          <FText name="guardianPhone" label="Parent or guardian's phone" type="tel" hint={PHONE_HINT} required />
        </Row>
        <FCheckbox
          name="guardianConsent"
          label="My parent or guardian has read this form and agrees to me taking part"
          required
        />
      </div>
    </>
  );
}

export function ContactForm({ id = "contact" }: { id?: string }) {
  return (
    <FormShell
      type="contact"
      id={id}
      labels={labels}
      kinds={{ consent: "boolean" }}
      submitLabel="Send message"
      successTitle="Message sent"
      successNext={<p>Someone from the CREATE Hub Ghana team will reply to the email address you gave us.</p>}
    >
      <Row>
        <FText name="name" label="Your name" autoComplete="name" required />
        <FText name="email" label="Email address" type="email" autoComplete="email" hint={EMAIL_HINT} required />
      </Row>
      <FText name="phone" label="Phone (optional)" type="tel" autoComplete="tel" hint={PHONE_HINT} className="sm:max-w-[calc(50%-var(--space-m)/2)]" />
      <FText name="subject" label="What is it about?" required />
      <FTextarea name="message" label="Your message" hint="At least 10 characters." rows={6} required />
      <Consent />
    </FormShell>
  );
}

export function SchoolInterestForm({
  id = "schools",
  programmes,
  programmeId,
}: {
  id?: string;
  /** Programmes a school can ask for. */
  programmes: { id: string; label: string }[];
  /** Fixes the programme (on a programme page). */
  programmeId?: string;
}) {
  return (
    <FormShell
      type="school_interest"
      id={id}
      labels={labels}
      kinds={{ consent: "boolean", studentCount: "number", programmeId: "optional" }}
      fixed={programmeId ? { programmeId } : {}}
      submitLabel="Register your school's interest"
      successTitle="Thank you, your school is on our list"
      successNext={
        <p>
          The team will contact you to talk about dates, how many students can take part and what a visit
          involves. Nothing is booked until you agree a date with us.
        </p>
      }
    >
      <FText name="schoolName" label="School name" required />
      <Row>
        <FText name="contactName" label="Your name" autoComplete="name" required />
        <FSelect
          name="role"
          label="Your role at the school"
          required
          options={[
            { value: "head_teacher", label: "Head teacher" },
            { value: "teacher", label: "Teacher" },
            { value: "stem_coordinator", label: "STEM coordinator" },
            { value: "administrator", label: "Administrator" },
            { value: "other", label: "Other" },
          ]}
        />
      </Row>
      <Row>
        <FText name="email" label="Email address" type="email" autoComplete="email" hint={EMAIL_HINT} required />
        <FText name="phone" label="Phone (optional)" type="tel" autoComplete="tel" hint={PHONE_HINT} />
      </Row>
      <Row>
        <FSelect name="region" label="Region" options={regions} placeholder="Choose a region" required />
        <FText name="town" label="Town (optional)" />
      </Row>
      <FChoices
        name="schoolLevel"
        legend="School level"
        required
        columns={3}
        options={[
          { value: "jhs", label: "Junior high (JHS)" },
          { value: "shs", label: "Senior high (SHS)" },
          { value: "both", label: "Both" },
        ]}
      />
      <Row>
        {programmeId ? null : (
          <FSelect name="programmeId" label="Programme you're interested in (optional)" options={programmes.map((p) => ({ value: p.id, label: p.label }))} placeholder="Not sure yet" />
        )}
        <FText name="studentCount" label="Roughly how many students? (optional)" type="number" inputMode="numeric" min={1} max={10000} />
      </Row>
      <FTextarea name="message" label="Anything else we should know? (optional)" rows={4} />
      <Consent />
    </FormShell>
  );
}

export function StudentApplicationForm({
  id = "students",
  programmes,
  programmeId,
}: {
  id?: string;
  /** Programmes currently taking applications. */
  programmes: { id: string; label: string }[];
  programmeId?: string;
}) {
  return (
    <FormShell
      type="student_application"
      id={id}
      labels={labels}
      kinds={{ consent: "boolean", guardianConsent: "boolean" }}
      fixed={programmeId ? { programmeId } : {}}
      submitLabel="Send my application"
      successTitle="Application received"
      successNext={
        <p>
          We&apos;ll contact you, or your parent or guardian if you are under 18, about the next steps. Keep an eye on
          the email or phone number you gave us.
        </p>
      }
    >
      {programmeId ? null : (
        <FSelect
          name="programmeId"
          label="Which programme do you want to join?"
          options={programmes.map((p) => ({ value: p.id, label: p.label }))}
          placeholder="Choose a programme"
          required
        />
      )}
      <FText name="fullName" label="Your full name" autoComplete="name" required />
      <Row>
        <FText name="email" label="Email address" type="email" autoComplete="email" hint="Give an email or a phone number, or both." />
        <FText name="phone" label="Phone" type="tel" autoComplete="tel" hint={PHONE_HINT} />
      </Row>
      <AgeAndGuardian />
      <Row>
        <FText name="schoolName" label="Your school (optional)" />
        <FSelect
          name="schoolLevel"
          label="Where are you studying?"
          required
          options={[
            { value: "jhs", label: "Junior high school (JHS)" },
            { value: "shs", label: "Senior high school (SHS)" },
            { value: "tertiary", label: "University or college" },
            { value: "not_in_school", label: "Not in school right now" },
          ]}
        />
      </Row>
      <FSelect name="region" label="Region" options={regions} placeholder="Choose a region" required className="sm:max-w-[calc(50%-var(--space-m)/2)]" />
      <FTextarea name="motivation" label="Why do you want to join?" hint="A few sentences is enough: at least 20 characters." rows={5} required />
      <Consent />
    </FormShell>
  );
}

export function VolunteerForm({ id = "volunteers" }: { id?: string }) {
  return (
    <FormShell
      type="volunteer"
      id={id}
      labels={labels}
      kinds={{ consent: "boolean", areasOfInterest: "array" }}
      submitLabel="Offer to volunteer"
      successTitle="Thank you for offering your time"
      successNext={
        <p>
          We&apos;ll get in touch when a role matches your skills, region and availability, for example mentoring at a
          workshop or helping at a tour stop.
        </p>
      }
    >
      <Row>
        <FText name="fullName" label="Your full name" autoComplete="name" required />
        <FText name="email" label="Email address" type="email" autoComplete="email" hint={EMAIL_HINT} required />
      </Row>
      <Row>
        <FText name="phone" label="Phone (optional)" type="tel" autoComplete="tel" hint={PHONE_HINT} />
        <FSelect name="region" label="Region you live in" options={regions} placeholder="Choose a region" required />
      </Row>
      <FText name="occupation" label="What do you do? (optional)" hint="For example: software developer, teacher, student." />
      <FChoices
        name="areasOfInterest"
        type="checkbox"
        legend="Which areas could you help with? (optional)"
        columns={2}
        options={CORE_AREAS.map((a) => ({ value: a, label: CORE_AREA_LABELS[a] }))}
      />
      <FChoices
        name="availability"
        legend="When are you usually free?"
        required
        columns={3}
        options={[
          { value: "weekdays", label: "Weekdays" },
          { value: "weekends", label: "Weekends" },
          { value: "flexible", label: "Flexible" },
        ]}
      />
      <FTextarea name="skills" label="Skills you'd bring (optional)" rows={3} />
      <Consent />
    </FormShell>
  );
}

export function PartnershipForm({ id = "partners" }: { id?: string }) {
  return (
    <FormShell
      type="partnership"
      id={id}
      labels={labels}
      kinds={{ consent: "boolean" }}
      submitLabel="Send enquiry"
      successTitle="Enquiry sent"
      successNext={
        <p>
          The team will reply to arrange a conversation about what your organisation would like to support and how
          we could work together.
        </p>
      }
    >
      <Row>
        <FText name="organisationName" label="Organisation name" autoComplete="organization" required />
        <FText name="organisationUrl" label="Organisation website (optional)" type="url" hint="A full link, like https://example.org" />
      </Row>
      <Row>
        <FText name="contactName" label="Your name" autoComplete="name" required />
        <FText name="jobTitle" label="Your job title (optional)" autoComplete="organization-title" />
      </Row>
      <Row>
        <FText name="email" label="Email address" type="email" autoComplete="email" hint={EMAIL_HINT} required />
        <FText name="phone" label="Phone (optional)" type="tel" autoComplete="tel" hint={PHONE_HINT} />
      </Row>
      <FChoices
        name="partnershipType"
        legend="What kind of partnership are you thinking of?"
        required
        columns={2}
        options={[
          { value: "sponsorship", label: "Sponsorship", hint: "Funding a programme, event or the tour" },
          { value: "programme_delivery", label: "Running a programme with us", hint: "Trainers, mentors, venues" },
          { value: "in_kind", label: "In-kind support", hint: "Equipment, software, transport" },
          { value: "media", label: "Media and outreach" },
          { value: "other", label: "Something else" },
        ]}
      />
      <FTextarea name="message" label="Tell us what you have in mind" hint="At least 20 characters." rows={5} required />
      <Consent />
    </FormShell>
  );
}

export function EventRegistrationForm({
  id = "register",
  eventId,
  disabled = false,
}: {
  id?: string;
  eventId: string;
  disabled?: boolean;
}) {
  return (
    <FormShell
      type="event_registration"
      id={id}
      labels={labels}
      kinds={{ consent: "boolean", guardianConsent: "boolean" }}
      fixed={{ eventId }}
      disabled={disabled}
      submitLabel="Register for this event"
      successTitle="You're registered"
      successNext={
        <p>
          Your place is recorded. Before the event we&apos;ll send the venue details and timings to the email or phone
          number you gave us.
        </p>
      }
    >
      <FText name="fullName" label="Your full name" autoComplete="name" required />
      <Row>
        <FText name="email" label="Email address" type="email" autoComplete="email" hint="Give an email or a phone number, or both." />
        <FText name="phone" label="Phone" type="tel" autoComplete="tel" hint={PHONE_HINT} />
      </Row>
      <FSelect
        name="attendeeType"
        label="You're coming as a"
        required
        options={[
          { value: "student", label: "Student" },
          { value: "teacher", label: "Teacher" },
          { value: "parent", label: "Parent or guardian" },
          { value: "partner", label: "Partner or sponsor" },
          { value: "other", label: "Other" },
        ]}
      />
      <FText name="schoolOrOrganisation" label="School or organisation (optional)" />
      <AgeAndGuardian />
      <Consent />
    </FormShell>
  );
}
