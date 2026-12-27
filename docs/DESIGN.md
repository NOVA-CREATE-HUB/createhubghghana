# CREATE Hub Ghana: design system

This is the visual system every page and the CMS build from. Tokens live in `src/styles/tokens.css` and are exposed to Tailwind v4 through `@theme`. **Use the tokens. Do not add colours, fonts, radii or shadows.** If you need something that is not here, ask the lead and add it here first.

---

## 1. Concept: the network

The logo is a map of Ghana crossed by a network of lines and nodes, fading from deep indigo in the north to teal in the south. We treat that as the brand's literal promise: **every school, student and partner is a node; CREATE is the network that connects them.** The site does not decorate itself with the network, it *reports* it. On the home page an accurate map of Ghana draws the CHSSET tour from CMS data, one school at a time, and that is the one orchestrated motion moment on the site. Everywhere else the network appears as a small, consistent visual language rather than as ornament:

| Mark | Meaning | Used for |
|---|---|---|
| Filled node (solid circle) | Confirmed, real, live | verified figures, active programmes, the current page in the nav |
| Hollow node (ring) | Not yet confirmed | "Figure pending verification", "Sample content", planned programmes (CREATE Labs) |
| Line between nodes | A connection someone can make | pathway links, "how to take part" steps |
| Gold node with indigo ring | A place where people took part | CHSSET tour stops on the map |

Because the honesty markers use the same vocabulary as the map, "pending" and "sample" read as part of the design, not as warnings bolted on. That is how we meet the brief's demand that demo data is "clearly identified" without making the site look unfinished.

The acronym (**C**areer **R**eadiness through **E**ducation, **A**pplications, **T**echnology, **E**mpowerment) is the storytelling backbone of About: six letters, six chapters, set as display type.

**Change from the lead's starting direction:** none to the concept. One addition: the map is not a separate band further down the home page. It sits beside the hero and stays in view (CSS `position: sticky`, no scroll-jacking) while the visitor reads the hero and the CHSSET tour list, so the brand mark, the "who we are" sentence and the evidence share one screen. On phones it follows the pathways.

---

## 2. Colour

All values were sampled from `public/brand/create-hub-ghana-logo.png` with sharp (pixel reads at the north of the map, the south of the map, the network nodes and the wordmark), then extended. Contrast ratios are WCAG 2.x, computed, not estimated.

### Core tokens

| Token | Hex | Source / role |
|---|---|---|
| `--color-night` | `#161138` | Sampled: the north of the map. Primary text, dark surfaces, primary buttons. |
| `--color-night-hover` | `#2A2257` | Hover state of night buttons (paper text 13.26:1). |
| `--color-teal` | `#04B19A` | Sampled: the south of the map. Fills, map, network lines, the footer rule. **Never text on light surfaces.** |
| `--color-teal-ink` | `#00705F` | Teal darkened for text: links and verified marks on light surfaces. |
| `--color-sika` | `#F2B630` | Warm accent. *Sika* is Twi for gold, and the Gold Coast is Ghana's old name; the same yellow is kente's colour of wealth and the band that carries the Black Star on the flag. Fill only: the "Get involved" button and CHSSET tour-stop nodes. **Never text on light surfaces.** |
| `--color-sika-hover` | `#F6C65A` | Hover state of the join button (night text 11.22:1). |
| `--color-paper` | `#F5F6F8` | Sampled: the logo's wordmark. Page background. A cool neutral, not cream. |
| `--color-surface` | `#FFFFFF` | Raised surfaces: form fields, menus, tooltips on paper. |
| `--color-mist` | `#E3E7EE` | Cool band for alternating sections (impact). |
| `--color-lagoon` | `#D7F1EC` | Teal tint for the "verified" chip and selected rows. |
| `--color-muted` | `#4F4B6B` | Secondary text (indigo-tinted grey). |
| `--color-line` | `#C9CDD8` | Decorative rules and dividers only. Not for control borders. |
| `--color-control` | `#6E6A88` | Borders of inputs, checkboxes, selects (non-text 3:1 met). |
| `--color-danger` | `#B42318` | Form errors. |
| `--color-on-night-muted` | `#C3BFD9` | Secondary text on night. |

### Measured pairings

| Text / foreground | Background | Ratio | Use |
|---|---|---|---|
| night `#161138` | paper `#F5F6F8` | **16.58:1** | body and headings |
| night | surface `#FFFFFF` | **17.93:1** | fields, menus |
| night | mist `#E3E7EE` | **14.45:1** | impact band |
| night | lagoon `#D7F1EC` | **15.10:1** | verified chip |
| night | teal `#04B19A` | **6.63:1** | text on teal fills |
| night | sika `#F2B630` | **9.83:1** | "Get involved" button |
| muted `#4F4B6B` | paper | **7.61:1** | secondary text |
| muted | surface | **8.23:1** | hints in fields |
| muted | mist | **6.64:1** | secondary text in impact band |
| teal-ink `#00705F` | paper | **5.58:1** | links |
| teal-ink | lagoon | **5.08:1** | "Verified" label |
| danger `#B42318` | paper / surface | **6.08:1 / 6.57:1** | error messages |
| control `#6E6A88` | paper / surface | **4.76:1 / 5.15:1** | input borders (needs 3:1) |
| paper | night | **16.58:1** | text on dark sections |
| on-night-muted `#C3BFD9` | night | **10.05:1** | secondary text on dark |
| teal | night | **6.63:1** | links on dark |
| sika | night | **9.83:1** | focus ring and highlights on dark |
| teal on paper | — | 2.50:1 | **fails: never use teal as text on light** |
| sika on paper | — | 1.69:1 | **fails: never use sika as text on light** |
| line on paper | — | 1.47:1 | decorative only |

### Focus ring

`outline: var(--focus-width) solid var(--focus-color)` (3px) with `outline-offset: 3px`. `--focus-color` is night on light surfaces (16.58:1 against paper); inside `.on-night` it switches to sika (9.83:1); on teal fills it stays night (6.63:1). Map nodes, which sit on both indigo and teal, use a two-tone ring: 3px paper next to the node and 3px night outside. Focus is always `:focus-visible`, never removed.

### Gradients

The only gradient on the site is the logo's own north-to-south fade (`night` to `teal`), and only as the fill of the Ghana map and the small brand mark. No gradient washes, no glows, no glassmorphism, no blurred blobs. Light theme only for this phase.

---

## 3. Type

Both families verified in `next/font/google` (`font-data.json`):

| Family | Axes / weights | Role |
|---|---|---|
| **Ojuju** (Chisaokwu Joboson, Nigeria) | variable `wght` 200 to 800 | Display and headings at `--text-step-1` and up, programme short names, numbers in the impact sentence. Weights used: 800 (h1), 700 (h2, h3), 500 (impact sentence). Its letterforms are expressive, so never below 19px and never for nav, buttons or form labels. |
| **Atkinson Hyperlegible Next** (Braille Institute) | variable `wght` 200 to 800, plus italic | Body, UI, nav, buttons, forms, tables. Weights used: 400 body, 600 nav, emphasis and buttons, 700 strong. |
| **Ga Maamli** (Ghanaian designers; inspired by Accra's hand-painted street signage) | 400 only | **One moment only:** the word "CHSSET" in the home page tour section, as a street-poster headline for the touring summit. Not for any other text. |

Rejected for this project: Inter, Space Grotesk, Geist, Roboto, Montserrat, and any monospace "data label" face.

### Fluid scale

A modular scale that widens from about 1.2 on a 320px phone to about 1.333 at 1440px. Every `clamp()` keeps `max ≤ 2.5 × min`.

| Token | clamp | Min to max | Use |
|---|---|---|---|
| `--text-step--1` | `clamp(0.875rem, 0.85rem + 0.12vw, 0.9375rem)` | 14 to 15px | small print, markers, captions |
| `--text-step-0` | `clamp(1rem, 0.95rem + 0.25vw, 1.125rem)` | 16 to 18px | body |
| `--text-step-1` | `clamp(1.1875rem, 1.1rem + 0.45vw, 1.4375rem)` | 19 to 23px | lead paragraphs, h4 |
| `--text-step-2` | `clamp(1.4rem, 1.2rem + 0.9vw, 1.95rem)` | 22 to 31px | h3 |
| `--text-step-3` | `clamp(1.7rem, 1.35rem + 1.6vw, 2.65rem)` | 27 to 42px | h2 |
| `--text-step-4` | `clamp(2.05rem, 1.5rem + 2.6vw, 3.6rem)` | 33 to 58px | page titles |
| `--text-step-5` | `clamp(2.3rem, 1.6rem + 3.4vw, 4.6rem)` | 37 to 74px | home h1 |

Large screens: the root font size steps to 112.5% at ≥1920px and 125% at ≥2560px, so type, spacing and the container scale together and a 2560px screen looks like a larger 1440px screen, not a stretched one.

### Rules

- Line length: body copy `max-width: 66ch` (`--measure`), lead text `56ch`, headings `22ch`.
- Line height: body 1.6, lead 1.45, headings 1.05 (h1) to 1.2 (h3).
- Letter spacing: Ojuju display at -0.02em above 40px; never track out body or labels.
- **Sentence case everywhere**, including buttons, nav and labels. No all-caps labels and no eyebrow labels above headings. Acronyms (CHSSET, STEMeep, RAU-PAM) keep their own casing.
- `text-wrap: balance` on headings, `text-wrap: pretty` on paragraphs to avoid orphans.
- Numbers in statistics use `font-variant-numeric: tabular-nums lining-nums`.

---

## 4. Space, radius, elevation, grid

### Spacing (4px base)

`--space-3xs 0.25rem`, `--space-2xs 0.5rem`, `--space-xs 0.75rem`, `--space-s 1rem`, `--space-m 1.5rem`, `--space-l 2rem`, `--space-xl 3rem`, `--space-2xl 4rem`, `--space-3xl 6rem`.
Fluid: `--space-section: clamp(3.5rem, 2.5rem + 5vw, 7.5rem)` between page sections, `--space-gutter: clamp(1rem, 0.6rem + 1.6vw, 2rem)` between grid columns, `--space-page: clamp(1.25rem, 0.6rem + 3.2vw, 3rem)` page margin.

### Radius varies with hierarchy

| Token | Value | Use |
|---|---|---|
| `--radius-mark` | 2px | honesty markers, tags |
| `--radius-control` | 6px | inputs, buttons, selects |
| `--radius-panel` | 14px | tooltips, mobile menu panel, form panels |
| `--radius-frame` | 28px | image slots and the map's caption frame |
| `--radius-node` | 999px | nodes only (circles) |

Section bands and list rows have no radius. There is no single radius applied to everything.

### Elevation

No soft grey drop shadows. Depth comes from colour and line:

- **Level 0:** flat on paper.
- **Level 1:** 1px `--color-line` border, or a change of surface (paper to surface, paper to mist).
- **Level 2 (floating: tooltips, open menus):** surface plus a 1px night border plus `--shadow-float: 0 10px 30px -12px rgb(22 17 56 / 0.35)`, an indigo-tinted shadow used only for things that float over content.
- **Pressed:** buttons move 1px down; no shadow.

### Grid and breakpoints

12 columns with `--space-gutter`, page margin `--space-page`, content capped at `--page-max: 88rem` (1408px at 16px root; 1760px at 2560px with the 125% root). Long-form text sits in 7 or 8 columns, never full width.

| Name | Min width | What changes |
|---|---|---|
| base | 320px | single column, header shows mark, "Get involved" and Menu |
| `xs` | 375px | (reserved) |
| `sm` | 640px | wordmark text appears beside the mark |
| `md` | 768px | two-column splits begin, programme rows go to two columns |
| `lg` | 1024px | full nav visible; hero and map side by side; map becomes sticky |
| `xl` | 1440px | design reference width; scale reaches its maximum |
| `2xl` | 1920px | root 112.5% |
| `3xl` | 2560px | root 125% |

---

## 5. Motion

| Token | Value | Use |
|---|---|---|
| `--dur-feedback` | 100ms | press, hover colour |
| `--dur-quick` | 200ms | menus, tooltips, disclosure |
| `--dur-base` | 280ms | page view transitions |
| `--dur-max` | 400ms | the ceiling for any UI transition |
| `--ease-out` | `cubic-bezier(0.2, 0.7, 0.2, 1)` | things arriving |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | things moving |
| `--ease-draw` | `cubic-bezier(0.55, 0.1, 0.25, 1)` | the map's lines drawing |

- **One signature moment per page.** Home: the CHSSET network draws itself once when the map enters the viewport (lines draw in tour order, each stop's node appears as its line arrives; about 1.6s in total, the only motion longer than 400ms on the site). About: the six acronym letters set in sequence once. Other pages: no orchestrated motion.
- **Page navigation:** React `<ViewTransition>` in the `(site)` layout gives a 280ms crossfade of the main content; the header and footer do not move. Browsers without the View Transitions API navigate instantly, which is the fallback.
- **`prefers-reduced-motion: reduce`:** all transitions and view transitions are removed; the map renders in its final state.
- **Banned:** fade-up-on-scroll for every section, scroll-jacking, smooth-scroll libraries, parallax, autoplaying carousels, hover lift on every card.
- **No JS, no problem.** Everything is visible without JavaScript. The map hides its lines for the draw only inside `@media (scripting: enabled)`, and only until the script runs.

---

## 6. Components

All primitives live in `src/components/ui/`. Site chrome lives in `src/components/site/`.

### Header (`site/header.tsx`)
- Paper background, 1px line under it, not sticky (sticky headers eat phone screens).
- Left: brand mark (a small Ghana silhouette with the logo's fade and three network lines) plus "CREATE Hub Ghana" in Ojuju 700 from `sm` up (below that the name is visually hidden so the CTA and Menu fit on one line). Links to `/`.
- `lg` and up: About, Programmes, Events, Impact, News, Partners, Contact (Atkinson 600), then the **Get involved** button (sika fill, night text). The current page shows a filled node under its label plus `aria-current="page"`.
- Below `lg`: the **Get involved** button stays visible, beside a **Menu** button (`<details>`/`<summary>` disclosure, so it works without JS; JS closes it on navigation and on Escape). The panel lists all links at `--text-step-2` with 48px rows.
- A skip link ("Skip to main content") is the first focusable element.

### Footer (`site/footer.tsx`)
Night background, a 6px teal rule on top (the south of the map, the end of the page). Columns: the organisation (name, the acronym in full, a one-line description); contact (email, phone, Bibiani address, as real links); site links; "Supported by" sponsor slot (shows "Sponsoring institution to be confirmed" with a Sample content marker until the CMS fills it); and the demo notice link: "About the sample content on this site".

### Buttons (`ui/button.tsx`: `Button`, `ButtonLink`)
| Variant | Look | Use |
|---|---|---|
| `primary` | night fill, paper text | the main action in a section |
| `join` | sika fill, night text | "Get involved" and pathway sign-ups only |
| `secondary` | 2px night border, transparent | secondary actions |
| `quiet` | teal-ink text, underline on hover | inline actions |
Sizes: `md` is 44px tall minimum, `lg` 52px. States: hover darkens or tints in 100ms; `:active` moves 1px down; `:focus-visible` gets the focus ring; `disabled` and `aria-disabled` use 45% opacity and `cursor: not-allowed`; `loading` keeps the label, adds a small rotating ring and `aria-busy`. Labels say exactly what happens: "Register for this event", "Send enquiry". No arrows appended to text.

### Links
Body links are teal-ink, underlined (1px, `text-underline-offset: 0.2em`), thicker underline on hover. Links on night are teal. Never colour alone.

### Form fields (`ui/field.tsx`)
Label above the control (Atkinson 600), optional hint under the label in muted, control on surface with a 1.5px `--color-control` border and `--radius-control`, 48px tall. Errors: the border turns danger, a message appears under the control beginning with what to fix ("Enter an email address like name@school.edu.gh"), wired with `aria-invalid` and `aria-describedby`. Required fields are marked "(required)" in the label text, not with a lone asterisk.

### Honesty markers
- **`DemoBadge`, "Sample content":** a hollow node plus the words, night text on surface with a 1px dashed night border and `--radius-mark`. Dashed means "draft". Placed at the top of any demo item, never hidden in a tooltip.
- **`PendingVerification`, "Figure pending verification":** a hollow node plus the words, in muted text. The `inline` variant fits next to a number. Optional `source` prop renders "Source: …" after it. When a figure is verified, the marker becomes `Verified` with a filled teal-ink node on lagoon.

### Stats
Figures are not a row of big numbers. On the home page they are set **inside a sentence**, so each figure carries its own meaning: "We have worked with **800+** students in **3+** schools…". Each figure is Ojuju 800. A pending figure has a dotted underline (unconfirmed) and a verified one a solid teal-ink underline, with screen-reader text "(pending verification)" / "(verified)"; a legend with a hollow node and the source line follow the sentence. (A small ring beside each number was tried and rejected: it read as a degree sign.) On the Impact page the same data becomes a table (figure, what it counts, source, status) that editors and judges can scan.

### Programme layouts
- **Index:** a list of rows, not cards. Each row: the short name as display type (CHSSET, STEMeep, RAU-PAM, Ghana Investment Tour, CREATE Labs); the full name; one-sentence summary; who it is for; status node (filled = running, hollow = planned). Planned programmes have a dashed top rule.
- **Detail:** see section 8.

### Event list
Grouped by month with the month as a sticky subheading. Each event is a row: date block (day number in Ojuju, weekday in small text), title, town and region, programme, and status ("Registration open" / "Full" / "Past"). Past events collapse into a quieter list.

### Story layout
One story per page as an editorial spread: a large pull figure or pull line *only if it is a real, consented quote*; otherwise the headline carries it. Consent and demo markers at the top.

### Partner wall
Names set in Ojuju 600 in flowing columns, logos only when `approved` and the file exists. The sponsor sits alone above the wall with "Our sponsor" as a plain heading. Unapproved partners carry "Listed on our current website; approval to be confirmed".

### Empty states
An empty list shows one sentence saying what will appear here and, if there is one, the action that fills it ("No events are open for registration. Schools can ask us to bring CHSSET to them."), with a hollow node. No illustrations, no sad faces.

---

## 7. Imagery without photos

We have no real photos. The design must look complete without them, and must not use stock or AI-generated people.

- **Typography carries the page.** Programme short names, the acronym letters and real figures are the "images".
- **The map is the hero image.** Generated from Natural Earth (public domain), drawn from data.
- **Image slots (`ui/image-slot`, next phase):** CMS images sit in a frame with `--radius-frame`. When an image is missing, the slot renders a network pattern generated from the item's slug (a deterministic set of 5 to 8 nodes and lines in night on mist) with the item's short name. That way a missing image looks intentional and each item gets a distinct, on-brand placeholder. Captions and credits sit under the frame.
- **Partner logos:** only approved ones, greyscale-free, on surface, in a fixed-height box.
- **Adinkra symbols:** considered and deliberately not used on the home page. They may be used on About only where the meaning fits the text, named in the caption: *Sankofa* ("go back and get it": learning from the past) beside the vision, *Nkyinkyim* (life's journey, adaptability) beside the tour story. Not as background wallpaper.
- **Icons:** none from emoji. The node, ring and line marks above are the icon set.

---

## 8. Page layouts

Desktop wireframes at `lg`+. Every page lists its phone order below.

### Home: hero, map, programmes, impact, news, partners

The first screen answers: who (CREATE Hub Ghana, a youth nonprofit in Bibiani), who for (students, schools, volunteers, partners), what next (three pathways), within ten seconds.

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ [▲] CREATE Hub Ghana   About Programmes Events Impact News Partners Contact  [Get involved] │
├───────────────────────────────────────────────┬──────────────────────────────┤
│ Career readiness for young                    │   ┌──── Ghana map ─────┐     │
│ Ghanaians, starting in                        │   │ night→teal fill     │     │
│ their schools.                       (h1)     │   │ data lines only     │     │
│                                               │   │ ● gold tour stops   │ sticky
│ CREATE Hub Ghana is a youth nonprofit from    │   │   + labels          │     │
│ Bibiani… (lead, 2 sentences)                  │   └─────────────────────┘     │
│                                               │   caption: each gold node is  │
│ Find your way in                              │   a school the tour visited   │
│ ───────────────────────────────────────────── │                              │
│ I'm a student            Find a programme  ○  │                              │
│ I represent a school     Bring us to you   ○  │                              │
│ I want to partner or     Give time, skills ○  │                              │
│ volunteer                or support           │                              │
│                                               │                              │
│ CHSSET (Ga Maamli, the one poster moment)     │                              │
│ The tour so far (h2) + paragraph              │                              │
│ 1 Bibiani  Western North  students: tbc  ○    │                              │
│ 2 Kumasi   Ashanti …                          │                              │
│ [See the CHSSET programme]                    │                              │
├───────────────────────────────────────────────┴──────────────────────────────┤
│ Programmes (h2)                                                              │
│ CHSSET        Senior high schools   summary ……………………………………       ●       │
│ STEMeep       Junior high schools   summary ……………………………………       ●       │
│ RAU-PAM       Young Africans        …                                ●       │
│ Ghana Investment Tour  [Sample content] …                            ●       │
│ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  │
│ CREATE Labs   Planned               …                                ○       │
├──────────────────────────────────────── mist band ───────────────────────────┤
│ So far we have worked with 800+ students in 3+ schools and 3+ communities,  │
│ and launched 1 CREATE Club. (figures in Ojuju 800, each ○ pending)          │
│ Source line.                                                                 │
├──────────────────────────────────────────────────────────────────────────────┤
│ News (h2)                           │ Listed partners (h2)                   │
│ Lead post (h3 big, summary)         │ Absa        GCTU        Soko           │
│ ─ post 2                            │ Access Bank IoT Network …              │
│ ─ post 3                            │ (approval to be confirmed)             │
├──────────────────────────────────────────────────────────────────────────────┤
│ Footer (night, teal rule)                                                    │
└──────────────────────────────────────────────────────────────────────────────┘
```
Phone: header (mark, Get involved, Menu), h1, lead, pathways, map, CHSSET tour + stop list, programmes, impact sentence, news, partners, footer.

### About: the acronym as six chapters

```
│ About CREATE Hub Ghana (h1)  lead: who we are, where, since when (if known)  │
│ ┌──┐                                                                         │
│ │C │ Career readiness   paragraph on the goal: young people ready for work   │
│ │R │ …through            (the letters stack down the left as a sticky column; │
│ │E │ Education           each chapter's letter fills (●) as you reach it —    │
│ │A │ Applications        a plain IntersectionObserver class, no scrubbing)   │
│ │T │ Technology                                                              │
│ │E │ Empowerment                                                             │
│ Vision / Mission (two quotes from the real site, attributed to CREATE)       │
│ Values: Pan-Africanism, Innovation, Empowerment, Sustainability (4 rows)     │
│ Team (CMS; empty state until real people are added)                          │
│ Where we are: Bibiani, Western North (small map with one node)              │
```
Phone: letters sit inline at the start of each chapter instead of a sticky column.

### Programmes index

```
│ Programmes (h1)  lead: five programmes, who each is for                      │
│ Filter: [All] [Senior high] [Junior high] [Young adults] [Running|Planned]   │
│ ── rows as on home, but each row expands to: objectives (3 bullets),         │
│    eligibility, how to take part, [Apply / Register interest]                │
│ Core areas strip: STEM · AI, robotics and coding · … as a 2-col list         │
```

### Programme detail (e.g. CHSSET)

```
│ CHSSET (display, huge)                         status ● Running            │
│ CREATE High School Summit & Exhibition Tour (h1)                           │
│ summary (lead)                                                             │
├──────────────── 8 cols ─────────────────┬──────── 4 cols (sticky) ─────────┤
│ What it does (h2) description           │ Who it's for                     │
│ Objectives (h2) list                    │ Eligibility                      │
│ How to take part (h2): steps joined by  │ Figures (pending markers)        │
│ a line (●──●──●), real sequence         │ [Apply as a school] (join)       │
│ Tour map (CHSSET only, reused)          │ [Apply as a student]             │
│ Upcoming events for this programme      │                                  │
│ Related stories                         │                                  │
```
Phone: the side panel moves directly under the lead, so eligibility and the apply button come first.

### Events

```
│ Events (h1)   [Upcoming] [Past]   region select                             │
│ December 2026 (sticky month heading)                                        │
│ ┌──┐                                                                        │
│ │14│ CHSSET: Bibiani stop   Bibiani, Western North   Registration open  ›  │
│ │Mon                                                                       │
│ ...                                                                         │
│ Past events: compact list (date, title, town)                               │
```

### Event detail

```
│ ← All events                                                                 │
│ Title (h1)                                                                   │
│ ┌ facts strip ──────────────────────────────────────────────────────────────┐│
│ │ Date and time │ Place, region │ Programme │ Places left / capacity      ││
│ └───────────────────────────────────────────────────────────────────────────┘│
│ Description (7 cols)              │ Registration form (5 cols, surface panel)│
│                                   │ name, email, school, role, consent      │
│                                   │ [Register for this event]               │
│ Location: small Ghana map, one node                                          │
```

### Impact stories

```
│ Impact (h1)  lead                                                           │
│ The figures table: figure │ what it counts │ source │ status (○/●)          │
│ Stories: alternating editorial spreads, not a grid                          │
│   [frame or network placeholder]  Headline, 2-para excerpt, Read the story  │
│   Headline, excerpt                       [frame]                            │
│ Reports: list of PDFs with size and year, [Download PDF (1.2 MB)]           │
```

### News and resources

```
│ News and resources (h1)   tabs: [News] [Learning materials] [Downloads]     │
│ News: lead story wide, then a dated list (date in left column, 2 cols)      │
│ Learning materials: rows with level and length                              │
│ Downloads: file rows: name, type, size, [Download]                          │
```

### Get involved: four pathways

```
│ Get involved (h1)   lead: choose the route that fits you                    │
│ ┌ jump nav: Students │ Schools │ Volunteers │ Partners ┐ (anchor links)       │
│ Students (h2)      what you get · who can join · [Apply to a programme]     │
│   inline form (Field components)                                            │
│ Schools (h2)       bring CHSSET or STEMeep · what we need from you · form    │
│ Volunteers (h2)    roles · time commitment · form                           │
│ Partners (h2)      ways to support · link to Sponsor & partners · form      │
│ Each pathway: a node on a vertical line on the left (these ARE four         │
│ separate routes, so no numbers; the line shows they join one network).      │
```

### Sponsor and partners

```
│ Our sponsor and partners (h1)                                               │
│ Sponsor: approved logo, one paragraph, link                                 │
│ Partners: the partner wall (names / approved logos)                         │
│ Partner with us: what partners do (3 rows) + partnership enquiry form       │
```

### Contact

```
│ Contact us (h1)                                                             │
│ ┌ 5 cols ─────────────────────┐ ┌ 7 cols ────────────────────────────────┐  │
│ │ Email (link)                │ │ Contact form: name, email, topic        │  │
│ │ Phone (tel link)            │ │ (select), message, [Send message]       │  │
│ │ Address, Bibiani            │ │                                         │  │
│ │ small map, one node         │ │                                         │  │
│ └─────────────────────────────┘ └─────────────────────────────────────────┘  │
```

---

## 9. Plan review and rejected defaults

Before building, the plan was checked against the generic patterns that make sites read as machine-made. What changed:

| Considered | Rejected because | Instead |
|---|---|---|
| A full-bleed dark indigo hero with teal highlights | Reads as "near-black page with one neon accent", and buries the map | Light paper hero; the map itself carries the indigo |
| A row of four big numbers with small labels | The default stat treatment, and it strips each figure of its meaning and its caveat | Figures set inside one sentence, each with its own pending marker |
| A 3-up card grid for programmes | Identical cards are the "repetitive card layout" the brief penalises | A typographic index of rows led by the programme short names |
| Numbered "01 / 02 / 03" pathways | The pathways are parallel choices, not a sequence | Unnumbered rows; numbers only for the tour stops, which are ordered by visit |
| All-caps tracked eyebrows above headings | Template chrome | No eyebrows; headings stand alone in sentence case |
| A cream background | The most common generated palette | The logo's own cool wordmark white `#F5F6F8` |
| Terracotta accent | Common default, and unrelated to Ghana's story here | Sika gold, tied to the Gold Coast, kente and the flag |
| Soft grey shadow under every card | Generic elevation | Borders and surface changes; one indigo shadow for floating things |
| Fade-up on every section | Generic motion | One draw on the map, nothing else moves unless asked |
| Stock or AI photos of students | Irrelevant imagery penalty; we have none real | Map, type and generated network placeholders |
| "→" appended to links and buttons | Template chrome | Plain verbs; the node mark appears only on pathway rows |
| Anything from the organisation's current site (emerald `#10B981`, Space Grotesk and Outfit, white page with green gradient washes, rounded glass cards in 4-up grids, a centred hero with a rotating headline and pill badge, "Four Pillars of Change" / "Numbers That Matter" / "Trusted By" labels, fade-up on every block) | The organisation called it raw and dull; it is a source of facts only | The logo's own indigo and teal plus sika gold, Ojuju and Atkinson, a left-aligned hero beside a live map, plain descriptive headings ("Programmes", "Listed partners"), one motion moment |
| Middle-dot meta strings | Template chrome | Separate labelled fields, or plain commas |

**Chanel's rule, applied after the screenshot review:** the first build drew a faint lattice between Ghana's 16 regional capitals inside the map, echoing the logo. It was removed. It was decoration posing as data, a third kind of line competing with the real tour lines, and it contradicted the concept: the site reports the network, it does not decorate with it. Every line on the map now stands for a real (or clearly marked sample) connection.

### Notes for the next agents
- Use `Container`, `SectionHeading`, `ButtonLink`, `Field`, `DemoBadge` and `PendingVerification` rather than restyling.
- The CHSSET map takes `TourStop[]` with `{ id, name, town, region, lat, lng, students, verified, isDemo, visitedOn }`. Keep coordinates in degrees; the component projects them.
- Rebuild the map outline with `node scripts/build-ghana-map.ts` (output is committed).
- No new colours. If a state seems to need one, it probably needs a node mark instead.
