"use client";

import { SUBMISSION_STATUS_LABELS, SUBMISSION_TYPE_LABELS, type SubmissionDetail, type SubmissionStatus } from "@create/contract";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { messageOf, submissionsApi } from "@/lib/api-client";
import { useConfirm } from "../dialog";
import { useSession, WHY_NOT } from "../session";
import { useToast } from "../toast";
import { useResource } from "../use-resource";
import { Btn, ErrorBlock, formatDateTime, LoadingBlock, PageHeader, SampleChip } from "../ui";
import { SubmissionStatusChip } from "./inbox";
import { CARD } from "./list-kit";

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
  const rows: [string, ReactNode][] = [
    ...(item.programme ? ([["Programme", item.programme.title]] as [string, ReactNode][]) : []),
    ...(item.event ? ([["Event", item.event.title]] as [string, ReactNode][]) : []),
    ...entries.map(([key, value]): [string, ReactNode] => [
      labelFor(key),
      key === "email" && typeof value === "string" && value ? (
        <a href={`mailto:${value}`} className="text-teal-ink underline underline-offset-2">
          {value}
        </a>
      ) : (
        valueFor(value)
      ),
    ]),
  ];

  return (
    <>
      <PageHeader
        back={{ href: "/admin/inbox", label: "Forms inbox" }}
        title={item.name || item.email || "Submission"}
        description={`${SUBMISSION_TYPE_LABELS[item.type]}, received ${formatDateTime(item.createdAt)}`}
        actions={
          <div className="flex items-center gap-2">
            {item.isDemo ? <SampleChip /> : null}
            <SubmissionStatusChip status={item.status} />
          </div>
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[minmax(0,1fr)_26rem]">
        <section aria-labelledby="sent-title" className={cx(CARD, "overflow-hidden pb-3")}>
          <h2 id="sent-title" className="px-5 pt-6 pb-3 font-display text-[22px] leading-tight font-bold sm:px-7 sm:pt-7">
            What they sent
          </h2>
          <dl className="mx-5 divide-y divide-[#EFEDE6] text-[15px] leading-relaxed sm:mx-7">
            {rows.map(([label, value]) => (
              <div key={label} className="grid gap-1 py-4 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-6">
                <dt className="text-[14px] font-semibold text-muted">{label}</dt>
                <dd className="break-words whitespace-pre-wrap">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-8">
          <StatusCard item={item} canUpdate={canUpdate} busy={busy} onUpdate={(body, done) => void update(body, done)} />
          <NotesCard item={item} canUpdate={canUpdate} busy={busy === "notes"} notes={notes} onNotes={setNotes} onSave={() => void update({ notes: notes ?? item.notes }, "Notes saved")} />

          <section aria-labelledby="history-title" className={cx(CARD, "p-6 sm:p-7")}>
            <h2 id="history-title" className="font-display text-[22px] leading-tight font-bold">
              History
            </h2>
            <ol className="mt-3 flex flex-col gap-3 text-[15px]">
              {item.updatedBy ? (
                <HistoryItem when={item.updatedAt}>Last changed by {item.updatedBy.name}</HistoryItem>
              ) : null}
              <HistoryItem when={item.createdAt}>Received from the {SUBMISSION_TYPE_LABELS[item.type].toLowerCase()} form</HistoryItem>
            </ol>
          </section>

          {can("users.manage") ? (
            <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-[14px] text-muted">
              <span>Asked to remove their data?</span>
              <Btn variant="danger" onClick={() => void erase()}>
                Erase this submission
              </Btn>
            </div>
          ) : null}
        </aside>
      </div>
    </>
  );
}

function StatusCard({
  item,
  canUpdate,
  busy,
  onUpdate,
}: {
  item: SubmissionDetail;
  canUpdate: boolean;
  busy: string | null;
  onUpdate: (body: { status: SubmissionStatus }, done: string) => void;
}) {
  return (
    <section aria-labelledby="status-title" className={cx(CARD, "p-6 sm:p-7")}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="status-title" className="font-display text-[22px] leading-tight font-bold">
          Status
        </h2>
        <p className="text-[14px] text-muted">Currently: {SUBMISSION_STATUS_LABELS[item.status]}</p>
      </div>
      {canUpdate ? (
        <div className="mt-4 flex flex-wrap gap-2.5">
          {NEXT_STEPS.filter((s) => s.status !== item.status).map((step) => (
            <Btn
              key={step.status}
              variant={step.variant}
              loading={busy === step.status}
              onClick={() => onUpdate({ status: step.status }, `Marked as ${SUBMISSION_STATUS_LABELS[step.status].toLowerCase()}`)}
            >
              {step.label}
            </Btn>
          ))}
          {item.status === "new" ? null : (
            <Btn variant="quiet" onClick={() => onUpdate({ status: "new" }, "Marked as new")}>
              Mark as new
            </Btn>
          )}
        </div>
      ) : (
        <p className="mt-3 text-[15px] text-muted">{WHY_NOT.submissionsUpdate}</p>
      )}
    </section>

  );
}

function NotesCard({
  item,
  canUpdate,
  busy,
  notes,
  onNotes,
  onSave,
}: {
  item: SubmissionDetail;
  canUpdate: boolean;
  busy: boolean;
  notes: string | null;
  onNotes: (notes: string) => void;
  onSave: () => void;
}) {
  const dirty = notes !== null && notes !== item.notes;
  return (
    <section aria-labelledby="notes-title" className={cx(CARD, "p-6 sm:p-7")}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSave();
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="notes-title" className="font-display text-[22px] leading-tight font-bold">
            <label htmlFor="submission-notes">Internal notes</label>
          </h2>
          <span className="text-[14px] text-muted">Only CMS users see these</span>
        </div>
        <textarea
          id="submission-notes"
          value={notes ?? item.notes}
          onChange={(e) => onNotes(e.target.value)}
          rows={4}
          maxLength={5000}
          readOnly={!canUpdate}
          placeholder={canUpdate ? "Add a note for the team" : undefined}
          className={cx(
            "w-full resize-y rounded-[10px] border border-[#D6D2C6] bg-surface px-4 py-3 text-[15px] leading-relaxed text-night placeholder:text-[#6B6880]",
            "hover:border-night focus-visible:border-night focus-visible:outline-2 focus-visible:outline-offset-1 read-only:bg-[#FAF9F5]",
          )}
        />
        {canUpdate ? (
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] text-muted tabular-nums">{dirty ? `${(notes ?? "").length}/5000` : ""}</span>
            <Btn type="submit" variant={dirty ? "primary" : "secondary"} loading={busy} disabled={!dirty}>
              Save notes
            </Btn>
          </div>
        ) : null}
      </form>
    </section>
  );
}

function HistoryItem({ when, children }: { when: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-[#B9B4A6]" />
      <span className="min-w-0">
        <span className="block">{children}</span>
        <span className="block text-[14px] text-muted">{formatDateTime(when)}</span>
      </span>
    </li>
  );
}
