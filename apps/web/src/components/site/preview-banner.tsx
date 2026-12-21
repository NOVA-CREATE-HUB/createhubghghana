import { cacheLife } from "next/cache";
import { draftMode } from "next/headers";

/**
 * Shown only to signed-in editors in CMS preview (Next draft mode). Exiting
 * uses a GET form, not a link, so prefetching can never end the preview.
 */
export async function PreviewBanner() {
  "use cache";
  cacheLife("max");
  // Readable inside a cache scope; in draft mode this re-renders per request.
  const { isEnabled } = await draftMode();
  if (!isEnabled) return null;
  return (
    <aside
      aria-label="Preview"
      className="on-night sticky top-0 z-50 border-b-4 border-sika bg-night text-paper"
    >
      <div className="mx-auto flex max-w-(--page-max) flex-wrap items-center justify-between gap-(--space-s) px-(--space-page) py-2">
        <p className="font-semibold">
          Preview: you are seeing unpublished drafts. Visitors still see the published site.
        </p>
        <form action="/preview/disable" method="get">
          <input type="hidden" name="path" value="/" />
          <button
            type="submit"
            className="min-h-11 rounded-control border-2 border-paper px-3 font-semibold hover:bg-paper hover:text-night"
          >
            Exit preview
          </button>
        </form>
      </div>
    </aside>
  );
}
