import type { Item } from "@/lib/public-api";

/** Design photos per programme, used until the programme has its own gallery in the CMS. */
const DESIGN_PHOTOS: Record<string, [string, string][]> = {
  chsset: [
    ["chsset-auditorium", "Senior high students watching a CHSSET session in an auditorium"],
    ["strip-students", "Two students concentrating on a shared screen"],
    ["impact-girls", "Two schoolgirls in uniform talking on their campus"],
  ],
  stemeep: [
    ["stemeep-circuit", "Hands wiring a circuit board during a STEM session"],
    ["classroom-laptop", "Two pupils working together on a laptop in a classroom"],
    ["labs-drone", "A young woman assembling a drone at a workbench"],
  ],
  "rau-pam": [
    ["raupam-students", "Students in school uniform at a programme session"],
    ["impact-girls", "Two schoolgirls in uniform talking on their campus"],
    ["commit-schoolgirl", "A schoolgirl carrying her bag and exercise book"],
  ],
  "ghana-investment-tour": [
    ["invest-laptop", "A student working on a laptop"],
    ["classroom-laptop", "Two pupils working together on a laptop in a classroom"],
    ["strip-students", "Two students concentrating on a shared screen"],
  ],
  "create-labs": [
    ["labs-drone", "A young woman assembling a drone at a workbench"],
    ["stemeep-circuit", "Hands wiring a circuit board during a STEM session"],
    ["classroom-laptop", "Two pupils working together on a laptop in a classroom"],
  ],
};

/** Three photos for a programme: its CMS gallery when it has three images, otherwise the design photos. */
export function programmePhotoList(p: Item<"programme">): { src: string; alt: string }[] {
  const gallery = p.data.galleryMediaIds
    .map((id) => p.media[id])
    .filter((m) => m && m.kind === "image")
    .slice(0, 3)
    .map((m) => ({ src: m.url, alt: m.alt }));
  const photos = gallery.length === 3 ? gallery : (DESIGN_PHOTOS[p.slug] ?? DESIGN_PHOTOS.chsset).map(([f, alt]) => ({ src: `/v6/photos/${f}-sm.webp`, alt }));
  return photos;
}

/** Three photos across the full content width, directly under a programme's title and summary. */
export function ProgrammePhotos({ p }: { p: Item<"programme"> }) {
  return <PhotoRow photos={programmePhotoList(p)} />;
}

/** A row of three photos across the full content width. */
export function PhotoRow({ photos }: { photos: { src: string; alt: string }[] }) {
  return (
    <div className="grid grid-cols-3 gap-2 pt-(--space-s) sm:gap-3">
      {photos.map((ph) => (
        <figure key={ph.src} className="aspect-square overflow-hidden rounded-[12px] bg-mist sm:aspect-[4/3]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ph.src} alt={ph.alt} loading="lazy" className="size-full object-cover" />
        </figure>
      ))}
    </div>
  );
}
