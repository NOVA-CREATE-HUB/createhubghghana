"use client";

import { SUBMISSION_STATUS_LABELS, SUBMISSION_TYPE_LABELS, type SubmissionDetail, type SubmissionStatus } from "@create/contract";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { messageOf, submissionsApi } from "@/lib/api-client";
import { useConfirm } from "../dialog";
import { TextArea } from "../fields";
import { useSession, WHY_NOT } from "../session";
import { useToast } from "../toast";
import { useResource } from "../use-resource";
import { Btn, ErrorBlock, formatDateTime, LoadingBlock, Notice, PageHeader, Panel, SampleChip } from "../ui";
import { SubmissionStatusChip } from "./inbox";

const HIDDEN_KEYS = new Set(["website", "programmeId", "eventId"]);

const KEY_LABELS: Record<string, string> = {
  schoolName: "School",
  contactName: "Contact person",
  fullName: "Full name",
  email: "Email",
  phone: "Phone",
  region: "Region",
  town: "Town",
  schoolLevel: "School level",
  studentCount: "Number of students",
  ageGroup: "Age group",
  guardianName: "Parent or guardian",
  guardianPhone: "Parent or guardian's phone",
  guardianConsent: "Parent or guardian agreed",
  consent: "Agreed to data use",
  organisation: "Organisation",
  organisationName: "Organisation",
  message: "Message",
};

const VALUE_LABELS: Record<string, string> = {
  under_18: "Under 18",
  "18_plus": "18 or over",
  jhs: "Junior high (JHS)",
  shs: "Senior high (SHS)",
  both: "JHS and SHS",
  tertiary: "Tertiary",
  not_in_school: "Not in school",
  head_teacher: "Head teacher",
  stem_coordinator: "STEM coordinator",
};

function labelFor(key: string): string {
  if (KEY_LABELS[key]) return KEY_LABELS[key];
  const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function valueFor(value: unknown): string {
  if (value === true) return "Yes";
  if (value === false) return "No";
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.map(valueFor).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  const text = String(value);
  if (VALUE_LABELS[text]) return VALUE_LABELS[text];
  return /^[a-z]+(_[a-z]+)+$/.test(text) ? text.replace(/_/g, " ") : text;
}

const NEXT_STEPS: { status: SubmissionStatus; label: string; variant: "primary" | "secondary" }[] = [
  { status: "in_review", label: "Mark as in review", variant: "secondary" },
  { status: "accepted", label: "Accept", variant: "primary" },
  { status: "declined", label: "Decline", variant: "secondary" },
  { status: "archived", label: "Archive", variant: "secondary" },
];

export function SubmissionDetailScreen() {
  const { id } = useParams<{ id: string }>();
  const { can } = useSession();
  const toast = useToast();
  const confirm = useConfirm();
  const router = useRouter();
  const fetchItem = useCallback(() => submissionsApi.get(id), [id]);
  const { data: item, error, reload: load, setData: setItem } = useResource<SubmissionDetail>(fetchItem);
  const [notes, setNotes] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const canUpdate = can("submissions.update");

  const update = async (body: { status?: SubmissionStatus; notes?: string }, done: string) => {
    setBusy(body.status ?? "notes");
    try {
      const updated = await submissionsApi.update(id, body);
      setItem(updated);
      setNotes(null);
      toast.success(done);
    } catch (e) {
      toast.error(messageOf(e));
    } finally {
      setBusy(null);
    }
  };

  const erase = async () => {
    const ok = await confirm({
      title: "Erase this submission?",
      body: "Use this when someone asks for their data to be removed. It is deleted permanently.",
      confirmLabel: "Erase permanently",
      danger: true,
    });
    if (!ok) return;
    try {
      await submissionsApi.remove(id);
      toast.success("Erased");
      router.push("/admin/inbox");
    } catch (e) {
      toast.error(messageOf(e));
    }
  };

  if (error) return <ErrorBlock message={error} onRetry={load} />;
  if (!item) return <LoadingBlock />;

  const entries = Object.entries(item.payload).filter(([k]) => !HIDDEN_KEYS.has(k));

  return (
    <>
      <PageHeader
        back={{ href: "/admin/inbox", label: "Forms inbox" }}
        title={item.name || item.email || "Submission"}
        description={`${SUBMISSION_TYPE_LABELS[item.type]} · received ${formatDateTime(item.createdAt)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SubmissionStatusChip status={item.status} />
            {item.isDemo ? <SampleChip /> : null}
          </div>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="What they sent">
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[minmax(10rem,auto)_1fr]">
            {item.programme ? (
              <>
                <dt className="font-semibold text-muted">Programme</dt>
                <dd>{item.programme.title}</dd>
              </>
            ) : null}
            {item.event ? (
              <>
                <dt className="font-semibold text-muted">Event</dt>
                <dd>{item.event.title}</dd>
              </>
            ) : null}
            {entries.map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="font-semibold text-muted">{labelFor(key)}</dt>
                <dd className="break-words whitespace-pre-wrap">
                  {key === "email" && typeof value === "string" && value ? (
                    <a href={`mailto:${value}`} className="text-teal-ink underline underline-offset-2">
                      {value}
                    </a>
                  ) : (
                    valueFor(value)
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>
        <div className="flex flex-col gap-6">
          <Panel title="Status" description={`Currently: ${SUBMISSION_STATUS_LABELS[item.status]}`}>
            {canUpdate ? (
              <div className="flex flex-wrap gap-2">
                {NEXT_STEPS.filter((s) => s.status !== item.status).map((step) => (
                  <Btn
                    key={step.status}
                    variant={step.variant}
                    size="sm"
                    loading={busy === step.status}
                    onClick={() => void update({ status: step.status }, `Marked as ${SUBMISSION_STATUS_LABELS[step.status].toLowerCase()}`)}
                  >
                    {step.label}
                  </Btn>
                ))}
                {item.status === "new" ? null : (
                  <Btn size="sm" variant="quiet" onClick={() => void update({ status: "new" }, "Marked as new")}>
                    Mark as new
                  </Btn>
                )}
              </div>
            ) : (
              <p className="text-step--1 text-muted">{WHY_NOT.submissionsUpdate}</p>
            )}
          </Panel>
          <Panel title="Internal notes" description="Only CMS users see these.">
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                void update({ notes: notes ?? item.notes }, "Notes saved");
              }}
            >
              <TextArea label="Notes" value={notes ?? item.notes} onValue={setNotes} rows={5} max={5000} readOnly={!canUpdate} />
              {canUpdate ? (
                <div>
                  <Btn type="submit" loading={busy === "notes"} disabled={notes === null || notes === item.notes}>
                    Save notes
                  </Btn>
                </div>
              ) : null}
            </form>
            {item.updatedBy ? (
              <p className="mt-3 text-step--1 text-muted">
                Last changed by {item.updatedBy.name}, {formatDateTime(item.updatedAt)}
              </p>
            ) : null}
          </Panel>
          {can("users.manage") ? (
            <Notice>
              <p>Someone asked for their data to be removed?</p>
              <Btn size="sm" variant="danger" className="mt-2" onClick={() => void erase()}>
                Erase this submission
              </Btn>
            </Notice>
          ) : null}
        </div>
      </div>
    </>
  );
}
