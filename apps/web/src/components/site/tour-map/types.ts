/** One CHSSET school visit. Mirrors the CMS `tour_stop` payload. */
export type TourStop = {
  id: string;
  /** School name. */
  title: string;
  town: string;
  region: string | null;
  /** Degrees. Ghana spans roughly lat 4.7 to 11.2, lng -3.3 to 1.2. */
  lat: number;
  lng: number;
  /** ISO date (YYYY-MM-DD), or null if not recorded. */
  visitDate: string | null;
  studentsReached: number | null;
  verified: boolean;
  isDemo: boolean;
};
