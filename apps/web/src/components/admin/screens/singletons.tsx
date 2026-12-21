"use client";

import { DisclosureCard, SharePreview } from "../editor/editor-chrome";
import { SITE_HOST } from "../editor/editor-layout";
import { HOMEPAGE_FIELDS, NAVIGATION_FIELDS, normaliseHomepage, SETTINGS_FIELDS } from "../form/singleton-specs";
import type { Json } from "../form/spec";
import { SingletonEditorScreen } from "./singleton-editor";

const SEO_ASIDE = ["seo"];
const SETTINGS_BREAKS = { orgName: "Organisation" };

export function HomepageScreen() {
  return (
    <SingletonEditorScreen
      singletonKey="homepage"
      title="Homepage"
      fields={HOMEPAGE_FIELDS}
      previewPath="/"
      normalise={normaliseHomepage}
      aside={SEO_ASIDE}
    />
  );
}

export function NavigationScreen() {
  return <SingletonEditorScreen singletonKey="navigation" title="Menus and links" fields={NAVIGATION_FIELDS} previewPath="/" />;
}

function SettingsShare({ draft }: { draft: Json }) {
  const seo = (draft.seo ?? {}) as Json;
  return (
    <DisclosureCard title="Link preview" summary="How a shared link looks.">
      <SharePreview
        title={String(seo.defaultTitle ?? draft.orgName ?? "")}
        description={String(seo.description ?? "")}
        imageId={(seo.ogImageMediaId as string | null) ?? null}
        host={SITE_HOST}
      />
      <p className="mt-3 text-[0.8125rem] text-muted">
        Other pages: “{String(seo.titleTemplate || "%s").replace("%s", "About us")}”.
      </p>
    </DisclosureCard>
  );
}

export function SettingsScreen() {
  return (
    <SingletonEditorScreen
      singletonKey="site_settings"
      title="Site settings"
      fields={SETTINGS_FIELDS}
      previewPath="/"
      breaks={SETTINGS_BREAKS}
      extra={(draft) => <SettingsShare draft={draft} />}
    />
  );
}
