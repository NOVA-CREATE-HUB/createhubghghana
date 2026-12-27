"use client";

import { singletonSchema, type ContentStatus, type SingletonDetail, type SingletonKey } from "@create/contract";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { ApiClientError, messageOf, singletonApi } from "@/lib/api-client";
import {
  ConflictDialog,
  DisclosureCard,
  EditorBar,
  focusField,
  MoreMenu,
  PublishCard,
  PublishedBanner,
  RevisionsDialog,
  SaveIndicator,
  type PublishOutcome,
} from "../editor/editor-chrome";
import { EditorLayout, usePublishIssues } from "../editor/editor-layout";
import { FormSections, splitSections } from "../editor/sections";
import { useAutosave, type SaveResult } from "../editor/use-autosave";
import { Fields } from "../form/renderer";
import type { FieldSpec, Json } from "../form/spec";
import { useSession, WHY_NOT } from "../session";
import { useNavigationGuard } from "../shell";
import { useToast } from "../toast";
import { useResource } from "../use-resource";
import { SaveErrorNotice } from "./content-editor";
import { ErrorBlock, LoadingBlock } from "../ui";

type Props = {
  singletonKey: SingletonKey;
  title: string;
  fields: FieldSpec[];
  previewPath: string;
  /** Extra card in the side panel, given the current draft. */
  extra?: (draft: Json) => ReactNode;
  normalise?: (draft: Json) => Json;
  /** Field keys that start a new titled card, e.g. { orgName: "Organisation" }. */
  breaks?: Record<string, string>;
  /** Top-level groups shown in the side panel as a collapsed card (Search and sharing). */
  aside?: string[];
};

export function SingletonEditorScreen(props: Props) {
  const fetchDetail = useCallback(() => singletonApi.get(props.singletonKey) as Promise<SingletonDetail>, [props.singletonKey]);
  const { data: detail, error, reload } = useResource<SingletonDetail>(fetchDetail);
  if (error) return <ErrorBlock message={error} onRetry={reload} />;
  if (!detail) return <LoadingBlock label="Opening the editor…" />;
  return <SingletonEditor {...props} detail={detail} />;
}

const EDIT_CAP = {
  homepage: "singleton.editHomepage",
  navigation: "singleton.editNavigation",
  site_settings: "singleton.editSettings",
} as const;

function SingletonEditor({ singletonKey, title, fields, previewPath, extra, normalise, breaks, aside: asideKeys, detail }: Props & { detail: SingletonDetail }) {
  const { can } = useSession();
  const toast = useToast();
  const canEdit = can(EDIT_CAP[singletonKey]);
  const canPublish = canEdit && can("singleton.publish");
  const readOnly = !canEdit;
  const [status, setStatus] = useState<ContentStatus>(detail.status);
  const [nonce, setNonce] = useState(0);
  const [outcome, setOutcome] = useState<PublishOutcome | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [revisionsOpen, setRevisionsOpen] = useState(false);

  const initial = useMemo(() => (normalise ? normalise(detail.draft) : detail.draft), [detail.draft, normalise]);

  const save = useCallback(
    (doc: Json, expectedUpdatedAt: string) => singletonApi.save(singletonKey, { expectedUpdatedAt, draft: doc }),
    [singletonKey],
  );
  const onSaved = useCallback((r: SaveResult) => {
    setStatus(r.status);
    setNonce((n) => n + 1);
  }, []);

  const autosave = useAutosave<Json>({ initial, updatedAt: detail.updatedAt, save, onSaved, enabled: canEdit });
  const { doc, setDoc, flush, setFieldErrors } = autosave;
  const guard = useCallback(() => flush(), [flush]);
  useNavigationGuard(canEdit ? guard : null);
  const loadRevisions = useCallback(() => singletonApi.revisions(singletonKey).then((r) => r.items), [singletonKey]);

  const schema = useMemo(() => singletonSchema(singletonKey, "publish"), [singletonKey]);
  const issues = usePublishIssues(schema, doc, fields);
  const { sections, aside: asideSpecs } = useMemo(() => splitSections(fields, { breaks, aside: asideKeys }), [fields, breaks, asideKeys]);

  const reload = async () => {
    const fresh = await singletonApi.get(singletonKey);
    autosave.reset(normalise ? normalise(fresh.draft) : fresh.draft, fresh.updatedAt);
    setStatus(fresh.status);
    setNonce((n) => n + 1);
  };

  const publish = async () => {
    setBusy("publish");
    try {
      if (!(await flush())) {
        toast.error("Your latest changes couldn't be saved, so nothing was published. Fix the problem and try again.");
        return;
      }
      const res = await singletonApi.publish(singletonKey);
      setStatus(res.item.status);
      setNonce((n) => n + 1);
      setOutcome({ revalidated: res.revalidated, path: previewPath });
      toast.success(res.revalidated ? "Published. It's live on the site." : "Published. The site will update within a minute.");
    } catch (e) {
      if (e instanceof ApiClientError && e.isValidation) {
        setFieldErrors(e.fields);
        toast.error(e.message);
        const first = Object.keys(e.fields)[0];
        if (first) requestAnimationFrame(() => focusField(first));
      } else toast.error(messageOf(e));
    } finally {
      setBusy(null);
    }
  };

  const saveDraft = async () => {
    setBusy("save");
    const ok = await flush();
    setBusy(null);
    if (ok) toast.success("Saved as draft");
    else toast.error("Couldn't save. Check the highlighted fields and your connection, then try again.");
  };

  let reason: string | undefined;
  if (!canPublish) reason = singletonKey === "site_settings" ? WHY_NOT.settings : WHY_NOT.singleton;

  const bar = (toggle: ReactNode) => (
    <EditorBar
      title={title}
      status={status}
      indicator={
        <SaveIndicator state={autosave.state} lastSavedAt={autosave.lastSavedAt} error={autosave.error} onRetry={() => void autosave.retry()} readOnly={readOnly} />
      }
      previewToggle={toggle}
      onSave={canEdit ? () => void saveDraft() : undefined}
      saving={busy === "save"}
      onPublish={() => void publish()}
      publishing={busy === "publish"}
      publishLabel={status === "changed" ? "Publish changes" : "Publish"}
      publishBlockedReason={reason}
      menu={<MoreMenu actions={[{ label: "Published versions", onSelect: () => setRevisionsOpen(true) }]} />}
    />
  );

  const errors = autosave.fieldErrors;
  const live = status === "published" || status === "changed";
  const aside = (
    <>
      <PublishCard live={live} livePath={previewPath} issues={issues} reason={reason} />
      {asideSpecs.length ? (
        <DisclosureCard
          title="Search and sharing"
          summary="Optional"
          forceOpen={Object.keys(errors).some((k) => asideSpecs.some((s) => k.startsWith(`${s.key}.`)))}
        >
          <Fields specs={asideSpecs} value={doc} onChange={(next) => setDoc(next)} errors={errors} readOnly={readOnly} bare />
        </DisclosureCard>
      ) : null}
      {extra?.(doc)}
    </>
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
        {autosave.state === "error" && autosave.error ? <SaveErrorNotice message={autosave.error} onRetry={() => void autosave.retry()} /> : null}
        <FormSections sections={sections} value={doc} onChange={(next) => setDoc(next)} errors={errors} readOnly={readOnly} />
      </EditorLayout>
      <ConflictDialog conflict={autosave.conflict} onReload={() => void reload()} onKeepMine={() => void autosave.keepMine()} />
      <RevisionsDialog
        open={revisionsOpen}
        onClose={() => setRevisionsOpen(false)}
        loadList={loadRevisions}
        loadOne={(id) =>
          singletonApi.revision(singletonKey, id).then((r) => {
            const parsed = singletonSchema(singletonKey, "draft").safeParse(r.payload);
            const payload = (parsed.success ? parsed.data : r.payload) as Json;
            return normalise ? normalise(payload) : payload;
          })
        }
        canRestore={canEdit}
        specs={fields}
        onRestore={async (id) => {
          try {
            if (!(await flush())) return;
            const restored = await singletonApi.restore(singletonKey, id);
            autosave.reset(normalise ? normalise(restored.draft) : restored.draft, restored.updatedAt);
            setStatus(restored.status);
            setNonce((n) => n + 1);
            toast.success("Restored to the draft. Publish to make it live.");
          } catch (e) {
            toast.error(messageOf(e));
          }
        }}
      />
    </>
  );
}
