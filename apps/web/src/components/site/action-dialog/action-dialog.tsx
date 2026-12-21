"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ContactForm, PartnershipForm, SchoolInterestForm, StudentApplicationForm, VolunteerForm } from "@/components/site/forms/public-forms";
import "./action-dialog.css";

type Topic = "school" | "student" | "volunteer" | "partner" | "contact";
type Option = { id: string; label: string };

const TOPICS: { value: Topic; label: string; desc: string; title: string; intro: string }[] = [
  { value: "school", label: "Book a school visit", desc: "For heads, teachers and club patrons", title: "Bring CREATE Hub to your school", intro: "Tell us about your school and we'll plan a CHSSET or STEMeep visit with you." },
  { value: "student", label: "Join a programme", desc: "For students who want to take part", title: "Join a programme", intro: "Apply for a programme. We'll reply by email with the next steps." },
  { value: "volunteer", label: "Volunteer", desc: "Mentor students or help at events", title: "Volunteer with us", intro: "Mentor students or help at events. Tell us what you'd like to do." },
  { value: "partner", label: "Partner or sponsor", desc: "Fund or co-run a programme or event", title: "Partner with us", intro: "Sponsor a programme or an event, or work with us on one." },
  { value: "contact", label: "Something else", desc: "Ask us anything", title: "Talk to us", intro: "Tell us what you need and we'll reply by email." },
];

const TOPIC_ICON: Record<Topic, ReactNode> = {
  school: <path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-5h6v5M12 9.5v.01" />,
  student: <path d="M2 9l10-5 10 5-10 5zM6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v6" />,
  volunteer: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
  partner: <path d="M8 12l3 3 5-5M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0" />,
  contact: <path d="M4 5h16v11H9l-5 4zM8 9h8M8 12h5" />,
};

/** Which links open the pop-up instead of a new page, and with which form. */
function topicFor(url: URL): Topic | null | "pick" {
  if (url.pathname === "/contact") return "contact";
  if (url.pathname !== "/get-involved") return null;
  const map: Record<string, Topic> = { "#students": "student", "#schools": "school", "#volunteers": "volunteer", "#partners": "partner" };
  return map[url.hash] ?? "pick";
}

const Icon = {
  mail: <path d="M3 6h18v12H3zM3 7l9 6 9-6" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  pin: <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
};

export function ActionDialog({
  applying,
  schools,
  email,
  phone,
  phoneHref,
  address,
}: {
  applying: Option[];
  schools: Option[];
  email: string;
  phone: string;
  phoneHref: string;
  address: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.closest("dialog, nav")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      const t = topicFor(url);
      if (!t) return;
      e.preventDefault();
      e.stopPropagation(); // keep Next's <Link> from navigating
      setTopic(t === "pick" ? null : t);
      setRound((r) => r + 1);
      ref.current?.showModal();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  const current = TOPICS.find((t) => t.value === topic);
  const close = () => ref.current?.close();
  const forms: Record<Topic, ReactNode> = {
    school: <SchoolInterestForm id="dlg-schools" programmes={schools} />,
    student: <StudentApplicationForm id="dlg-students" programmes={applying} />,
    volunteer: <VolunteerForm id="dlg-volunteers" />,
    partner: <PartnershipForm id="dlg-partners" />,
    contact: <ContactForm id="dlg-contact" />,
  };

  return (
    <dialog
      ref={ref}
      className="adlg"
      aria-labelledby="adlg-title"
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="adlg-panel">
        <button className="adlg-close" type="button" onClick={close}>
          <span className="sr-only">Close</span>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 3l10 10M13 3 3 13" />
          </svg>
        </button>
        <div className="adlg-side">
          <h2 id="adlg-title">{current?.title ?? "Get involved"}</h2>
          <p className="adlg-intro">{current?.intro ?? "Choose what you'd like to do and fill in a short form. It takes about two minutes."}</p>
          <ul>
            <li>
              <svg viewBox="0 0 24 24" aria-hidden="true">{Icon.mail}</svg>
              <a href={`mailto:${email}`}>{email}</a>
            </li>
            {phone ? (
              <li>
                <svg viewBox="0 0 24 24" aria-hidden="true">{Icon.phone}</svg>
                <a href={phoneHref}>{phone}</a>
              </li>
            ) : null}
            <li className="adlg-addr">
              <svg viewBox="0 0 24 24" aria-hidden="true">{Icon.pin}</svg>
              <span>{address}</span>
            </li>
          </ul>
        </div>
        <div className="adlg-main">
          <fieldset className={topic ? "adlg-topics" : "adlg-topics adlg-topics-grid"}>
            <legend>{topic ? "What's it about?" : "What would you like to do?"}</legend>
            <div className="adlg-topic-row">
              {TOPICS.map((t) => (
                <label key={t.value} className="adlg-topic">
                  <input type="radio" name="adlg-topic" value={t.value} checked={topic === t.value} onChange={() => setTopic(t.value)} />
                  <span className="adlg-topic-box">
                    <svg viewBox="0 0 24 24" aria-hidden="true">{TOPIC_ICON[t.value]}</svg>
                    <span className="adlg-topic-text">
                      <span className="adlg-topic-label">{t.label}</span>
                      <span className="adlg-topic-desc">{t.desc}</span>
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {topic ? (
            <div key={`${topic}-${round}`} className="adlg-form">
              {forms[topic]}
            </div>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
