export const STAT_SOURCE = "createhubghana.org (Dec 2026), unverified";

/** Two sets that contradict each other on the current site; both seeded unverified (see CONTENT.md). */
export const HOME_STATS = [
  { slug: "students-empowered", title: "Students empowered", value: 800, suffix: "+" },
  { slug: "create-clubs-launched", title: "CREATE Club launched", value: 1, suffix: "" },
  { slug: "schools-reached", title: "Schools reached", value: 3, suffix: "+" },
  { slug: "communities-impacted", title: "Communities impacted", value: 3, suffix: "+" },
] as const;

export const PROGRAMME_STATS = [
  { programme: "chsset", slug: "chsset-students", title: "Students reached by CHSSET", value: 5000 },
  { programme: "chsset", slug: "chsset-schools", title: "Schools visited by CHSSET", value: 45 },
  { programme: "chsset", slug: "chsset-clubs", title: "Clubs started through CHSSET", value: 12 },
  { programme: "stemeep", slug: "stemeep-students", title: "STEMeep students", value: 3500 },
  { programme: "stemeep", slug: "stemeep-schools", title: "STEMeep schools", value: 30 },
  { programme: "stemeep", slug: "stemeep-projects", title: "STEMeep projects", value: 150 },
  { programme: "rau-pam", slug: "rau-pam-members", title: "RAU-PAM members", value: 1200 },
  { programme: "rau-pam", slug: "rau-pam-chapters", title: "RAU-PAM chapters", value: 8 },
  { programme: "rau-pam", slug: "rau-pam-events", title: "RAU-PAM events", value: 30 },
] as const;
