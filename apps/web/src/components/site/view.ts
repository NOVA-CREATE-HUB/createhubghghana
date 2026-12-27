import type { Audience } from "@create/contract";
import type { Item } from "@/lib/public-api";
import type { TourStop } from "./tour-map/types";

/** Small mappers from API items to what the components draw. */

export function toTourStops(items: Item<"tour_stop">[]): TourStop[] {
  return items.flatMap((i) => {
    const { lat, lng } = i.data;
    if (lat == null || lng == null) return [];
    return [
      {
        id: i.id,
        title: i.data.title,
        town: i.data.town,
        region: i.data.region || null,
        lat,
        lng,
        visitDate: i.data.visitDate || null,
        studentsReached: i.data.studentsReached,
        verified: i.data.verified,
        isDemo: i.isDemo,
      },
    ];
  });
}

export const AUDIENCE_LABELS: Record<Audience, string> = {
  students: "Students",
  schools: "Schools",
  volunteers: "Volunteers",
  partners: "Partners",
};

/** Who a programme is for, in plain words: the first listed beneficiary, else its audiences. */
export function audienceLabel(p: Item<"programme">["data"]): string {
  if (p.beneficiaries[0]) return p.beneficiaries[0];
  return p.audiences.map((a) => AUDIENCE_LABELS[a]).join(", ");
}

export function shortNameOf(p: Item<"programme">["data"]): string {
  return p.shortName || p.title;
}

export function isPlanned(p: Item<"programme">): boolean {
  return p.data.programmeStatus === "planned";
}

export type EventState = "open" | "full" | "closed" | "past";

/**
 * Registration state of an event, from its data and the API's live count.
 * `past` comes from the API's own upcoming/past split, so rendering never
 * reads the clock (which would stop the page being prerendered).
 */
export function eventState(e: Item<"event">, past: boolean): EventState {
  if (past) return "past";
  if (e.registration?.placesLeft === 0) return "full";
  return e.data.registrationOpen ? "open" : "closed";
}

export const EVENT_STATE_LABELS: Record<EventState, string> = {
  open: "Registration open",
  full: "Full",
  closed: "Registration closed",
  past: "Past",
};
