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
import { ApiClientError, contentApi, messageOf } from "@/lib/api-client";
import { useConfirm } from "../dialog";
import {
  ConflictDialog,
  focusField,
  MoreMenu,
  PublishChecklist,
  PublishedBanner,
  RevisionsDialog,
  SaveIndicator,
  SharePreview,
  type MenuAction,
  type PublishOutcome,
} from "../editor/editor-chrome";
import { EditorLayout, SITE_HOST, usePublishIssues } from "../editor/editor-layout";
import { useAutosave, type SaveResult } from "../editor/use-autosave";
import { Toggle } from "../fields";
import { CONTENT_CONFIG } from "../form/content-specs";
import { Fields } from "../form/renderer";
import type { Json } from "../form/spec";
import { invalidateRefs } from "../reference-picker";
import { useResource } from "../use-resource";
import { useSession, WHY_NOT } from "../session";
import { useNavigationGuard } from "../shell";
import { useToast } from "../toast";
import { Btn, ErrorBlock, LoadingBlock, Notice, Panel, StatusPill } from "../ui";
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
      back={{ href: `/admin/content/${type}`, label: `All ${labels.plural.toLowerCase()}` }}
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

  return (
    <>
      <EditorLayout
        bar={bar}
        previewPath={previewPath}
        previewNonce={nonce}
        banner={outcome ? <PublishedBanner outcome={outcome} onDismiss={() => setOutcome(null)} /> : null}
      >
        {readOnly ? <ReadOnlyNotice archived={detail.status === "archived"} /> : null}
        {autosave.error && autosave.state === "error" ? <SaveErrorNotice message={autosave.error} onRetry={() => void autosave.retry()} /> : null}

        <PublishingPanel
          publishReason={publishReason}
          issues={issues}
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
                livePath={publicPath}
              />
            ) : null
          }
          isDemo={doc.isDemo}
          onDemo={(isDemo) => setDoc((d) => ({ ...d, isDemo }))}
          locked={lockLive}
        />

        <div className="flex flex-col gap-6 pb-10">
          <Fields specs={config.fields} value={doc.draft} onChange={onDraft} errors={errors} readOnly={readOnly} />
          {config.routable ? <ItemLinkPreview draft={doc.draft} host={`${SITE_HOST}${publicPath ?? ""}`} /> : null}
        </div>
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

function PublishingPanel(props: {
  publishReason: string | undefined;
  issues: Parameters<typeof PublishChecklist>[0]["issues"];
  webAddress: ReactNode;
  isDemo: boolean;
  onDemo: (isDemo: boolean) => void;
  locked: boolean;
}) {
  return (
    <Panel title="Publishing" className="mb-5">
      <div className="flex flex-col gap-4">
        {props.publishReason ? <p className="hidden text-step--1 text-muted xl:block">{props.publishReason}</p> : null}
        <PublishChecklist issues={props.issues} />
        {props.webAddress}
        <Toggle
          label="Sample content"
          help="Mark anything that isn't real yet. The site shows a “Sample content” marker on it."
          checked={props.isDemo}
          onChecked={props.onDemo}
          disabled={props.locked}
        />
      </div>
    </Panel>
  );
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
  return <Notice className="mb-4">{archived ? ARCHIVED_NOTE : WHY_NOT.viewOnly}</Notice>;
}

export function SaveErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Notice tone="error" className="mb-4">
      <p className="font-semibold">Couldn&apos;t save: {message}</p>
      <p>Your changes are still here. Fix any highlighted fields or check your connection, then press Retry.</p>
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
    <Panel title="Link preview">
      <div className="max-w-md">
        <SharePreview
          title={pick(seo.title, draft.title) ?? ""}
          description={pick(seo.description, draft.summary) ?? ""}
          imageId={pick(seo.ogImageMediaId, draft.heroMediaId, draft.coverMediaId) ?? null}
          host={host}
        />
      </div>
    </Panel>
  );
}

export function EditorBar({
  back,
  title,
  status,
  indicator,
  previewToggle,
  onSave,
  saving,
  onPublish,
  publishing,
  publishLabel,
  publishBlockedReason,
  menu,
  description,
}: {
  back?: { href: string; label: string };
  title: string;
  status: ContentStatus;
  indicator: ReactNode;
  previewToggle: ReactNode;
  onSave?: () => void;
  saving: boolean;
  onPublish?: () => void;
  publishing: boolean;
  publishLabel: string;
  publishBlockedReason?: string;
  menu?: ReactNode;
  description?: string;
}) {
  return (
    <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
      <div className="min-w-0">
        {back ? (
          <a href={back.href} className="text-step--1 text-teal-ink underline underline-offset-2">
            {back.label}
          </a>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="truncate font-display text-[1.5rem] leading-tight font-bold">{title}</h1>
          <StatusPill status={status} />
          {indicator}
        </div>
        {description ? <p className="text-step--1 text-muted">{description}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {previewToggle}
        {onSave ? (
          <Btn onClick={onSave} loading={saving}>
            Save draft
          </Btn>
        ) : null}
        {onPublish ? (
          <Btn
            variant="primary"
            onClick={() => (publishBlockedReason ? undefined : onPublish())}
            aria-disabled={publishBlockedReason ? true : undefined}
            aria-describedby={publishBlockedReason ? "publish-why" : undefined}
            loading={publishing}
            title={publishBlockedReason}
          >
            {publishLabel}
          </Btn>
        ) : null}
        {menu}
      </div>
      {publishBlockedReason ? (
        <p id="publish-why" className="text-step--1 text-muted xl:hidden">
          {publishBlockedReason}
        </p>
      ) : null}
    </div>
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
  livePath,
}: {
  prefix: string;
  slug: string;
  onSlug: (slug: string) => void;
  auto: boolean;
  onAuto: () => void;
  error: string | null;
  readOnly: boolean;
  live: boolean;
  livePath: string | null;
}) {
  return (
    <div className="flex flex-col gap-1.5" data-path="slug">
      <label htmlFor="slug-input" className="font-semibold">
        Web address
      </label>
      <p id="slug-help" className="-mt-0.5 text-step--1 text-muted">
        The end of the page&apos;s link. Lowercase letters, numbers and hyphens.{" "}
        {auto ? "It follows the title until you change it." : null}
      </p>
      <div className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-1.5 rounded-control border-[1.5px] border-control bg-surface px-3 py-1.5 focus-within:border-night">
        <span className="text-step--1 text-muted">
          {SITE_HOST}
          {prefix}
        </span>
        <input
          id="slug-input"
          value={slug}
          readOnly={readOnly}
          onChange={(e) => onSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
          aria-invalid={error ? true : undefined}
          aria-describedby={`slug-help${error ? " slug-error" : ""}`}
          className="min-h-9 min-w-[8rem] flex-1 bg-transparent font-semibold outline-none"
          spellCheck={false}
          autoCapitalize="none"
        />
      </div>
      {error ? (
        <p id="slug-error" className="text-step--1 font-semibold text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-x-4 text-step--1">
        {!auto && !readOnly ? (
          <button type="button" onClick={onAuto} className="text-teal-ink underline underline-offset-2">
            Make it match the title
          </button>
        ) : null}
        {live && livePath ? (
          <a href={`/preview/disable?path=${encodeURIComponent(livePath)}`} target="_blank" rel="noreferrer" className="text-teal-ink underline underline-offset-2">
            Open the live page<span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : null}
      </div>
      {live && !readOnly ? (
        <p className="text-step--1 text-muted">Changing the address of a live page breaks links people have already shared.</p>
      ) : null}
    </div>
  );
}
