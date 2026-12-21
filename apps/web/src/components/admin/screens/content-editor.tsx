"use client";

import {
  CONTENT_TYPE_LABELS,
  contentSchema,
  SLUG_PATTERN,
  slugify,
  type ContentDetail,
  type ContentStatus,
  type ContentType,
} from "@create/contract";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { ApiClientError, contentApi, messageOf } from "@/lib/api-client";
import { useConfirm } from "../dialog";
import {
  CardRow,
  ConflictDialog,
  DisclosureCard,
  EditorBar,
  focusField,
  MoreMenu,
  PublishCard,
  PublishedBanner,
  RevisionsDialog,
  SaveIndicator,
  SharePreview,
  type MenuAction,
  type PublishOutcome,
} from "../editor/editor-chrome";
import { EditorLayout, SITE_HOST, usePublishIssues } from "../editor/editor-layout";
import { CONTENT_SECTION_BREAKS, FormSections, splitSections } from "../editor/sections";
import { useAutosave, type SaveResult } from "../editor/use-autosave";
import { FieldError, Toggle } from "../fields";
import { CONTENT_CONFIG } from "../form/content-specs";
import { Fields } from "../form/renderer";
import type { FieldSpec, Json } from "../form/spec";
import { invalidateRefs } from "../reference-picker";
import { useResource } from "../use-resource";
import { useSession, WHY_NOT } from "../session";
import { useNavigationGuard } from "../shell";
import { useToast } from "../toast";
import { ErrorBlock, LoadingBlock, Notice } from "../ui";
import { isContentType, NotFoundType } from "./content-list";

type Doc = { draft: Json; slug: string; isDemo: boolean };
type Meta = { status: ContentStatus; publishedAt: string | null; path: string | null; published: Json | null };

export function ContentEditorScreen() {
  const params = useParams<{ type: string; id: string }>();
  if (!isContentType(params.type)) return <NotFoundType />;
  return <ContentEditorLoader key={params.id} type={params.type} id={params.id} />;
}

function ContentEditorLoader({ type, id }: { type: ContentType; id: string }) {
  const fetchDetail = useCallback(
    () =>
      contentApi.get(type, id).then(
        (d) => d as ContentDetail,
        (e: unknown) => {
          if (e instanceof ApiClientError && e.status === 404) throw new Error("This item doesn't exist. It may have been deleted.");
          throw e;
        },
      ),
    [type, id],
  );
  const { data: detail, error, reload } = useResource<ContentDetail>(fetchDetail);

  if (error) return <ErrorBlock message={error} onRetry={reload} />;
  if (!detail) return <LoadingBlock label="Opening the editor…" />;
  return <ContentEditor type={type} detail={detail} />;
}

function slugError(slug: string): string | null {
  if (!slug) return "Add a web address";
  if (!SLUG_PATTERN.test(slug)) return "Use lowercase letters, numbers and single hyphens only, e.g. chsset-2027";
  return null;
}

function ContentEditor({ type, detail }: { type: ContentType; detail: ContentDetail }) {
  const config = CONTENT_CONFIG[type];
  const labels = CONTENT_TYPE_LABELS[type];
  const { can } = useSession();
  const toast = useToast();
  const confirm = useConfirm();
  const router = useRouter();

  const canEdit = can("content.edit") && detail.status !== "archived";
  const canPublish = can("content.publish");
  const readOnly = !canEdit;
  const lockLive = readOnly || (Boolean(detail.published) && !canPublish);

  const [meta, setMeta] = useState<Meta>({
    status: detail.status,
    publishedAt: detail.publishedAt,
    path: detail.path,
    published: detail.published,
  });
  const [nonce, setNonce] = useState(0);
  const [outcome, setOutcome] = useState<PublishOutcome | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [slugAuto, setSlugAuto] = useState(() => !detail.published && detail.slug === slugify(String(detail.draft.title ?? "")));

  const save = useCallback(
    async (doc: Doc, expectedUpdatedAt: string): Promise<SaveResult> => {
      const slugOk = config.routable && !slugError(doc.slug);
      const result = await contentApi.save(type, detail.id, {
        expectedUpdatedAt,
        draft: doc.draft,
        isDemo: doc.isDemo,
        ...(slugOk ? { slug: doc.slug } : {}),
      });
      return result;
    },
    [config.routable, detail.id, type],
  );

  const onSaved = useCallback((result: SaveResult) => {
    setMeta((m) => ({ ...m, status: result.status }));
    setNonce((n) => n + 1);
    invalidateRefs(type);
  }, [type, setMeta, setNonce]);

  const autosave = useAutosave<Doc>({
    initial: { draft: detail.draft, slug: detail.slug, isDemo: detail.isDemo },
    updatedAt: detail.updatedAt,
    save,
    onSaved,
    enabled: canEdit,
  });
  const { doc, setDoc, flush, fieldErrors, setFieldErrors } = autosave;

  const guard = useCallback(() => flush(), [flush]);
  const loadRevisions = useCallback(() => contentApi.revisions(type, detail.id).then((r) => r.items), [type, detail.id]);
  useNavigationGuard(canEdit ? guard : null);

  const { sections, aside: asideSpecs } = useMemo(
    () => splitSections(config.fields, { breaks: CONTENT_SECTION_BREAKS[type], aside: ["seo"] }),
    [config.fields, type],
  );
  const publishSchema = useMemo(() => contentSchema(type, "publish"), [type]);
  const issues = usePublishIssues(publishSchema, doc.draft, config.fields);
  const title = String(doc.draft.title ?? "");
  const publicPath = config.routable ? config.previewPath(doc.slug) : null;
  const previewPath = config.previewPath(doc.slug);
  const slugProblem = config.routable ? slugError(doc.slug) : null;
  const errors = { ...fieldErrors, ...(slugProblem ? { slug: slugProblem } : {}) };

  const onDraft = (draft: Json) => {
    setDoc((d) => {
      const nextTitle = String(draft.title ?? "");
      const slug = slugAuto && config.routable && nextTitle !== String(d.draft.title ?? "") ? slugify(nextTitle) || d.slug : d.slug;
      return { ...d, draft, slug };
    });
  };

  const reload = async () => {
    const fresh = await contentApi.get(type, detail.id);
    autosave.reset({ draft: fresh.draft, slug: fresh.slug, isDemo: fresh.isDemo }, fresh.updatedAt);
    setMeta({ status: fresh.status, publishedAt: fresh.publishedAt, path: fresh.path, published: fresh.published });
    setNonce((n) => n + 1);
  };

  const runAction = async (action: "publish" | "unpublish" | "archive" | "unarchive", verb: string) => {
    setBusy(action);
    try {
      if (!(await flush())) {
        toast.error(`Your latest changes couldn't be saved, so nothing was ${verb.toLowerCase()}. Fix the problem and try again.`);
        return null;
      }
      const res = await contentApi.action(type, detail.id, action);
      setMeta({ status: res.item.status, publishedAt: res.item.publishedAt, path: res.item.path, published: res.item.published });
      setNonce((n) => n + 1);
      invalidateRefs(type);
      return res;
    } catch (e) {
      reportActionError(e, setFieldErrors, toast.error);
      return null;
    } finally {
      setBusy(null);
    }
  };

  const publish = async () => {
    const res = await runAction("publish", "Published");
    if (!res) return;
    setOutcome({ revalidated: res.revalidated, path: res.item.path });
    toast.success(res.revalidated ? "Published. It's live on the site." : "Published. The site will update within a minute.");
  };

  const saveDraft = async () => {
    setBusy("save");
    const ok = await flush();
    setBusy(null);
    if (ok) toast.success("Saved as draft");
    else toast.error("Couldn't save. Check your connection and the highlighted fields, then try again.");
  };

  const unpublish = async () => {
    const ok = await confirm({
      title: `Unpublish “${title || "this item"}”?`,
      body: "It comes off the public site straight away. Your draft stays here, and you can publish it again later.",
      confirmLabel: "Unpublish",
      danger: true,
    });
    if (!ok) return;
    if (await runAction("unpublish", "Unpublished")) {
      setOutcome(null);
      toast.success("Unpublished. It's no longer on the site.");
    }
  };

  const archive = async () => {
    const ok = await confirm({
      title: `Archive “${title || "this item"}”?`,
      body: "It comes off the site and moves out of the main list. You can restore it from the Archived filter.",
      confirmLabel: "Archive",
      danger: true,
    });
    if (ok && (await runAction("archive", "Archived"))) toast.success("Archived");
  };

  const unarchive = async () => {
    if (await runAction("unarchive", "Restored")) {
      toast.success("Restored from the archive as a draft");
      window.location.reload();
    }
  };

  const duplicate = async () => {
    if (!(await flush())) return;
    try {
      const copy = await contentApi.duplicate(type, detail.id);
      toast.success("Duplicated. You're now editing the copy.");
      router.push(`/admin/content/${type}/${copy.id}`);
    } catch (e) {
      toast.error(messageOf(e));
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: `Delete “${title || "this item"}” permanently?`,
      body: (
        <>
          <p>This removes the {labels.singular.toLowerCase()} and all its published versions. It can&apos;t be undone.</p>
          <p className="mt-2 text-step--1 text-muted">To take it off the site but keep it, choose Archive instead.</p>
        </>
      ),
      confirmLabel: `Delete “${title || "item"}”`,
      danger: true,
    });
    if (!ok) return;
    try {
      await contentApi.remove(type, detail.id);
      invalidateRefs(type);
      toast.success("Deleted");
      router.push(`/admin/content/${type}`);
    } catch (e) {
      toast.error(messageOf(e));
    }
  };

  const isLive = meta.status === "published" || meta.status === "changed";
  const onSlug = (slug: string) => {
    setSlugAuto(false);
    setDoc((d) => ({ ...d, slug }));
  };
  const onAutoSlug = () => {
    setSlugAuto(true);
    setDoc((d) => ({ ...d, slug: slugify(String(d.draft.title ?? "")) || d.slug }));
  };
  const publishReason = publishBlock(canPublish, can("content.edit"));

  const actions = contentMenuActions({
    status: meta.status,
    canDuplicate: can("content.edit"),
    canDelete: can("content.delete"),
    publishReason,
    handlers: {
      revisions: () => setRevisionsOpen(true),
      duplicate: () => void duplicate(),
      unpublish: () => void unpublish(),
      archive: () => void archive(),
      unarchive: () => void unarchive(),
      remove: () => void remove(),
    },
  });

  const bar = (previewToggle: ReactNode) => (
    <EditorBar
      back={{ href: `/admin/content/${type}`, label: labels.plural }}
      title={title || `Untitled ${labels.singular.toLowerCase()}`}
      status={meta.status}
      indicator={
        <SaveIndicator state={autosave.state} lastSavedAt={autosave.lastSavedAt} error={autosave.error} onRetry={() => void autosave.retry()} readOnly={readOnly} />
      }
      previewToggle={previewToggle}
      onSave={canEdit ? () => void saveDraft() : undefined}
      saving={busy === "save"}
      onPublish={meta.status === "archived" ? undefined : () => void publish()}
      publishing={busy === "publish"}
      publishLabel={meta.status === "changed" ? "Publish changes" : "Publish"}
      publishBlockedReason={publishReason}
      menu={<MoreMenu actions={actions} />}
    />
  );

  const aside = (
    <ContentAside
      type={type}
      draft={doc.draft}
      onDraft={onDraft}
      seoSpecs={asideSpecs}
      errors={errors}
      readOnly={readOnly}
      publish={{ live: isLive, publishedAt: meta.publishedAt, livePath: publicPath, issues, reason: publishReason }}
      webAddress={
        config.routable ? (
          <WebAddress
            prefix={config.previewPath("").replace(/\/$/, "/")}
            slug={doc.slug}
            onSlug={onSlug}
            auto={slugAuto}
            onAuto={onAutoSlug}
            error={errors.slug ?? null}
            readOnly={lockLive}
            live={isLive}
          />
        ) : null
      }
      sample={
        <Toggle
          label="Sample content"
          help="Shows a “Sample content” marker on the site."
          checked={doc.isDemo}
          onChecked={(isDemo) => setDoc((d) => ({ ...d, isDemo }))}
          disabled={lockLive}
        />
      }
    />
  );

  return (
    <>
      <EditorLayout
        bar={bar}
        aside={aside}
        previewPath={previewPath}
        previewNonce={nonce}
        banner={outcome ? <PublishedBanner outcome={outcome} onDismiss={() => setOutcome(null)} /> : null}
      >
        {readOnly ? <ReadOnlyNotice archived={detail.status === "archived"} /> : null}
        {autosave.error && autosave.state === "error" ? <SaveErrorNotice message={autosave.error} onRetry={() => void autosave.retry()} /> : null}
        <FormSections sections={sections} value={doc.draft} onChange={onDraft} errors={errors} readOnly={readOnly} />
      </EditorLayout>

      <ConflictDialog
        conflict={autosave.conflict}
        onReload={() => void reload()}
        onKeepMine={() => void autosave.keepMine()}
      />
      <RevisionsDialog
        open={revisionsOpen}
        onClose={() => setRevisionsOpen(false)}
        loadList={loadRevisions}
        loadOne={(revisionId) => contentApi.revision(type, detail.id, revisionId).then((r) => r.payload)}
        canRestore={canEdit}
        specs={config.fields}
        onRestore={async (revisionId) => {
          try {
            if (!(await flush())) return;
            const restored = await contentApi.restore(type, detail.id, revisionId);
            autosave.reset({ draft: restored.draft, slug: restored.slug, isDemo: restored.isDemo }, restored.updatedAt);
            setMeta((m) => ({ ...m, status: restored.status }));
            setNonce((n) => n + 1);
            toast.success("Restored to the draft. Publish to make it live.");
          } catch (e) {
            toast.error(messageOf(e));
          }
        }}
      />
      {busy === "publish" ? (
        <span className="sr-only" role="status">
          Publishing…
        </span>
      ) : null}
    </>
  );
}

/** The side panel: publishing state, web address, sample flag, then Search and sharing (collapsed). */
function ContentAside(props: {
  type: ContentType;
  draft: Json;
  onDraft: (draft: Json) => void;
  seoSpecs: FieldSpec[];
  errors: Record<string, string>;
  readOnly: boolean;
  publish: Omit<Parameters<typeof PublishCard>[0], "children">;
  webAddress: ReactNode;
  sample: ReactNode;
}) {
  const config = CONTENT_CONFIG[props.type];
  const publicPath = props.publish.livePath ?? "";
  const seoOpen = Object.keys(props.errors).some((k) => k.startsWith("seo."));
  return (
    <>
      <PublishCard {...props.publish}>
        {props.webAddress ? <CardRow>{props.webAddress}</CardRow> : null}
        <CardRow>{props.sample}</CardRow>
      </PublishCard>
      {props.seoSpecs.length || config.routable ? (
        <DisclosureCard title="Search and sharing" summary="Optional" forceOpen={seoOpen}>
          <div className="flex flex-col gap-4">
            <Fields specs={props.seoSpecs} value={props.draft} onChange={props.onDraft} errors={props.errors} readOnly={props.readOnly} bare />
            {config.routable ? <ItemLinkPreview draft={props.draft} host={`${SITE_HOST}${publicPath}`} /> : null}
          </div>
        </DisclosureCard>
      ) : null}
    </>
  );
}

/** Why the Publish button is unavailable, worded for the person's role; undefined when they can publish. */
function publishBlock(canPublish: boolean, canEdit: boolean): string | undefined {
  if (canPublish) return undefined;
  return canEdit ? WHY_NOT.publish : WHY_NOT.viewOnly;
}

type MenuHandlers = Record<"revisions" | "duplicate" | "unpublish" | "archive" | "unarchive" | "remove", () => void>;

function contentMenuActions(opts: {
  status: ContentDetail["status"];
  canDuplicate: boolean;
  canDelete: boolean;
  publishReason: string | undefined;
  handlers: MenuHandlers;
}): MenuAction[] {
  const { status, publishReason, handlers } = opts;
  const isLive = status === "published" || status === "changed";
  const archived = status === "archived";
  return [
    { label: "Published versions", onSelect: handlers.revisions },
    { label: "Duplicate", onSelect: handlers.duplicate, hidden: !opts.canDuplicate },
    { label: "Unpublish", onSelect: handlers.unpublish, hidden: !isLive, disabledReason: publishReason },
    { label: "Archive", onSelect: handlers.archive, hidden: archived, disabledReason: publishReason, danger: true },
    { label: "Restore from archive", onSelect: handlers.unarchive, hidden: !archived, disabledReason: publishReason },
    { label: "Delete permanently", onSelect: handlers.remove, danger: true, disabledReason: opts.canDelete ? undefined : WHY_NOT.delete },
  ];
}

/** Validation errors highlight fields and jump to the first one; anything else is a toast. */
export function reportActionError(e: unknown, setFieldErrors: (f: Record<string, string>) => void, showError: (m: string) => void) {
  if (e instanceof ApiClientError && e.isValidation) {
    setFieldErrors(e.fields);
    showError(e.message || "Finish the highlighted fields first.");
    const first = Object.keys(e.fields)[0];
    if (first) requestAnimationFrame(() => focusField(first));
    return;
  }
  showError(messageOf(e));
}

const ARCHIVED_NOTE = "This item is archived. Restore it from the archive to edit it.";

function ReadOnlyNotice({ archived }: { archived: boolean }) {
  return <Notice>{archived ? ARCHIVED_NOTE : WHY_NOT.viewOnly}</Notice>;
}

export function SaveErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Notice tone="error">
      <p className="font-semibold">Couldn&apos;t save: {message}</p>
      <p>Your changes are still here. Fix the highlighted fields or check your connection, then retry.</p>
      <button type="button" className="mt-1 text-teal-ink underline underline-offset-2" onClick={onRetry}>
        Retry saving
      </button>
    </Notice>
  );
}

function ItemLinkPreview({ draft, host }: { draft: Json; host: string }) {
  const seo = (draft.seo ?? {}) as Json;
  const pick = (...values: unknown[]) => values.find((v) => typeof v === "string" && v.length > 0) as string | undefined;
  return (
    <SharePreview
      title={pick(seo.title, draft.title) ?? ""}
      description={pick(seo.description, draft.summary) ?? ""}
      imageId={pick(seo.ogImageMediaId, draft.heroMediaId, draft.coverMediaId) ?? null}
      host={host}
    />
  );
}

function WebAddress({
  prefix,
  slug,
  onSlug,
  auto,
  onAuto,
  error,
  readOnly,
  live,
}: {
  prefix: string;
  slug: string;
  onSlug: (slug: string) => void;
  auto: boolean;
  onAuto: () => void;
  error: string | null;
  readOnly: boolean;
  live: boolean;
}) {
  let help: string | null = null;
  if (live && !readOnly) help = "Changing it breaks links people have already shared.";
  else if (auto && !readOnly) help = "Follows the title until you edit it.";
  return (
    <div className="flex flex-col gap-2" data-path="slug">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor="slug-input" className="text-step--1 font-semibold">
          Web address
        </label>
        {!auto && !readOnly ? (
          <button type="button" onClick={onAuto} className="rounded-[4px] text-[0.8125rem] font-semibold text-teal-ink underline underline-offset-2">
            Match the title
          </button>
        ) : null}
      </div>
      <div
        className={cx(
          "flex min-w-0 flex-col rounded-control border bg-surface px-3.5 py-2 focus-within:border-teal-ink focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-(--focus-color)",
          error ? "border-danger" : "border-control/85 hover:border-control",
          readOnly && "bg-paper",
        )}
      >
        <span aria-hidden="true" className="truncate text-[0.8125rem] leading-snug text-muted">
          {SITE_HOST}
          {prefix}
        </span>
        <input
          id="slug-input"
          value={slug}
          readOnly={readOnly}
          onChange={(e) => onSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
          aria-invalid={error ? true : undefined}
          aria-describedby={[help ? "slug-help" : "", error ? "slug-error" : ""].filter(Boolean).join(" ") || undefined}
          className="min-w-0 bg-transparent text-step-0 leading-7 font-semibold outline-none focus-visible:outline-none"
          spellCheck={false}
          autoCapitalize="none"
        />
      </div>
      {error ? <FieldError id="slug-error" message={error} /> : null}
      {help ? (
        <p id="slug-help" className="text-[0.8125rem] leading-snug text-muted">
          {help}
        </p>
      ) : null}
    </div>
  );
}
