import type { ContentType, SingletonKey } from "./enums";

/**
 * Cache tags shared by the API (which sends them to web's /hooks/revalidate on
 * publish) and the web app (which puts them on its `fetch(..., { next: { tags } })`).
 *
 *   programme            every list or item of that type
 *   programme:chsset     one item, by slug
 *   homepage | navigation | settings   the singletons
 */
export const SINGLETON_TAGS: Record<SingletonKey, string> = {
  homepage: "homepage",
  navigation: "navigation",
  site_settings: "settings",
};

export const cacheTags = {
  contentList: (type: ContentType) => type,
  contentItem: (type: ContentType, slug: string) => `${type}:${slug}`,
  singleton: (key: SingletonKey) => SINGLETON_TAGS[key],
} as const;
