import Link from "next/link";
import { DemoBadge } from "@/components/ui/demo-badge";
import { NodeMark } from "@/components/ui/node-mark";
import type { Item, Media } from "@/lib/public-api";
import { EmptyState } from "./calm-notice";
import { NvArrow, NvButton } from "./news-v6/bits";

const RESOURCE_TYPES: Record<string, string> = {
  download: "Download",
  course: "Course",
  guide: "Guide",
  video: "Video",
  link: "Link",
};

function fileType(media: Media | null): string {
  if (!media) return "";
  if (media.mime === "application/pdf") return "PDF";
  return media.kind === "video" ? "Video" : media.mime.split("/")[1]?.toUpperCase() ?? "";
}

type Row = {
  id: string;
  title: string;
  summary: string;
  href: string;
  meta: string;
  file: Media | null;
  external: string;
  isDemo: boolean;
};

export function resourceRow(r: Item<"resource">): Row {
  const file = r.data.fileMediaId ? (r.media[r.data.fileMediaId] ?? null) : null;
  return {
    id: r.id,
    title: r.data.title,
    summary: r.data.summary,
    href: `/resources/${r.slug}`,
    meta: RESOURCE_TYPES[r.data.resourceType] ?? "Resource",
    file,
    external: r.data.externalUrl,
    isDemo: r.isDemo,
  };
}

export function reportRow(r: Item<"report">): Row {
  const file = r.data.fileMediaId ? (r.media[r.data.fileMediaId] ?? null) : null;
  return {
    id: r.id,
    title: r.data.title,
    summary: r.data.summary,
    href: `/impact/reports/${r.slug}`,
    meta: [r.data.period, r.data.year ? String(r.data.year) : ""].filter(Boolean).join(", ") || "Report",
    file,
    external: "",
    isDemo: r.isDemo,
  };
}

/** File rows: name, what it is, and a download action that says what you get. */
export function DownloadList({ rows, empty }: { rows: Row[]; empty: string }) {
  if (rows.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <ul className="nv-dl">
      {rows.map((r) => {
        const type = fileType(r.file);
        return (
          <li key={r.id} className="nv-dl-item">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2">
                <span className="nv-tag">
                  <NodeMark variant={r.file || r.external ? "filled" : "hollow"} className="text-teal-ink" />
                  {r.meta}
                </span>
                {r.isDemo ? <DemoBadge /> : null}
              </p>
              <h3 className="nv-dl-title">
                <Link href={r.href}>{r.title}</Link>
              </h3>
              <p className="nv-dl-sum">{r.summary}</p>
            </div>
            <div className="md:justify-self-end">
              <DownloadAction file={r.file} external={r.external} title={r.title} type={type} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function DownloadAction({ file, external, title, type }: { file: Media | null; external: string; title: string; type?: string }) {
  if (file) {
    return (
      <NvButton href={file.url} download>
        Download {type || fileType(file)}
        <span className="sr-only">: {title}</span>
      </NvButton>
    );
  }
  if (external) {
    return (
      <a href={external} rel="noopener" className="nv-text-link">
        Open the resource<span className="sr-only">: {title}</span>
        <NvArrow />
      </a>
    );
  }
  return <span className="nv-soon">Materials coming soon</span>;
}
