"use client";

import { SharePreview } from "../editor/editor-chrome";
import { SITE_HOST } from "../editor/editor-layout";
import { HOMEPAGE_FIELDS, NAVIGATION_FIELDS, normaliseHomepage, SETTINGS_FIELDS } from "../form/singleton-specs";
import type { Json } from "../form/spec";
import { Panel } from "../ui";
import { SingletonEditorScreen } from "./singleton-editor";

export function HomepageScreen() {
  return (
    <SingletonEditorScreen
      singletonKey="homepage"
      title="Homepage"
      description="Heading, buttons, featured items and the order of homepage sections."
      fields={HOMEPAGE_FIELDS}
      previewPath="/"
      normalise={normaliseHomepage}
    />
  );
}

export function NavigationScreen() {
  return (
    <SingletonEditorScreen
      singletonKey="navigation"
      title="Menus and links"
      description="The header menu, the header button, footer columns and small-print links."
      fields={NAVIGATION_FIELDS}
      previewPath="/"
    />
  );
}

function SettingsShare({ draft }: { draft: Json }) {
  const seo = (draft.seo ?? {}) as Json;
  return (
    <Panel title="Link preview" description="How a link to the homepage looks when shared, using the defaults above.">
      <div className="max-w-md">
        <SharePreview
          title={String(seo.defaultTitle ?? draft.orgName ?? "")}
          description={String(seo.description ?? "")}
          imageId={(seo.ogImageMediaId as string | null) ?? null}
          host={SITE_HOST}
        />
      </div>
      <p className="mt-3 text-step--1 text-muted">
        Other pages use the pattern “{String(seo.titleTemplate || "%s").replace("%s", "About us")}”.
      </p>
    </Panel>
  );
}

export function SettingsScreen() {
  return (
    <SingletonEditorScreen
      singletonKey="site_settings"
      title="Site settings"
      description="Organisation details, contact information, social links, logo and search defaults."
      fields={SETTINGS_FIELDS}
      previewPath="/"
      extra={(draft) => <SettingsShare draft={draft} />}
    />
  );
}
