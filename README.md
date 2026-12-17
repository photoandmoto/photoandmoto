# Photo & Moto

Motorsport history site — motocross, speedway, and enduro photography and
stories from the 1960s to today. Bilingual (Finnish primary, English
secondary), built with [Astro](https://astro.build) and deployed on
[Cloudflare Pages](https://pages.cloudflare.com).

**Live:** [www.photoandmoto.fi](https://www.photoandmoto.fi)

For deployment, environment setup, secrets, and operations, see
**[DEPLOYMENT.md](DEPLOYMENT.md)**.

---

## Quick start

```bash
npm install
npm run dev        # → http://localhost:4321
npm run build      # production build
npm run preview    # preview the build locally
```

Node.js 22.12+ required (Astro 6).

To test Sveltia CMS locally (no GitHub OAuth needed): set `local_backend: true`
in `public/admin/config.yml` (it's `false` by default — production mode), then
with the dev server running, open `http://localhost:4321/admin/` and choose
**Work with Local Repository** (Chromium browsers) to edit files on disk — no
proxy process required. Revert to `false` before committing.

---

## What's on the site

Bilingual public site (`/fi/...` and `/en/...`):

- **Etusivu / Home** — landing page; includes the community "Tunnetko näitä kuvia? / Do you recognize any of these photos?" help block
- **Galleria / Gallery** — curated photo collections, PhotoSwipe lightbox
- **Aikakone / Time Machine** — long-form articles
- **Lyhyesti / In Brief** (`/fi/pikauutiset`, `/en/in-brief`) — short AI-generated news flashes, submitted by contributors; FI required, EN optional per entry
- **Kalenteri** — race calendar
- **Tilastot** — stats pages (FIM World Champions, SM, Motocross des Nations, AMA, Trans-AMA)
- **MXGP 2026** — current season tracker
- **Podcast** — episodes
- **Tunnista kuva** — community mystery-photo identification
- **Toimituskeskus** (`/fi/toimitus`) — contributor + editorial hub; login gate, access-request flow
- **Avustajat** (`/fi/yleinen-kyna`) — contributor tools: article submission + AI pikauutinen form
- **PWA — Avustajan sovellus** (`/fi/app/`) — standalone mobile app (Android home screen); splash → login → Pikauutinen + Kuva tabs

---

## Editing content

The site has **two separate admin systems**, by deliberate design.

### Articles — Sveltia CMS at `/admin/`

Articles (the Aikakone content) are edited in **Sveltia CMS**, a git-based CMS
served from `public/admin/`.

- **URL:** `https://www.photoandmoto.fi/admin/` — login with GitHub
- Commits go straight to the `main` branch — production rebuilds
  automatically in ~2 minutes. There's no staging-preview step for content;
  Sveltia's own preview pane before save is the review step. (Deliberate
  change from an earlier dev-then-promote design — see `DECAP-MIGRATION.md`.)
- Bilingual: **FI required, EN optional** per article (enable EN per entry from
  the editor's ⋯ menu); written to `src/content/articles/{fi,en}/<slug>.md`
- **Quick Add templates** for MXGP and historical articles, with pre-filled
  category, tags, and a body skeleton
- Editors translate Finnish articles to English **by hand in the Sveltia
  editor** (FI and EN locales side by side), using Gemini
- Article frontmatter reference and the full workflow are in
  [DEPLOYMENT.md § Content management](DEPLOYMENT.md)

### Mystery photos + galleries — `/fi/yllapito`

The community photo-identification flow and gallery management run in the
original custom admin.

- **URL:** `https://www.photoandmoto.fi/fi/yllapito` — personal-account login
  (email + password, see [Authentication & access control](#authentication--access-control) below)
- Backed by `functions/api/mystery/*` and Cloudflare D1

### Contributor & editorial system — Avustajat / Toimituskeskus

`/fi/toimitus` (Toimituskeskus) is the entry point for the contributor +
editorial layer: **Avustajat** (`/fi/yleinen-kyna` — article + AI pikauutinen
submission) and **Toimitus** (`/fi/yllapito`, the custom admin above), plus the
public `/fi/pikauutiset` feed. Built on the same IAM/D1/GitHub App stack.

**Byline vs. identity.** Contributors choose their byline with a single
"Julkaise nimettömänä" checkbox; the server resolves it to their session name or
the house byline `Photo & Moto`. The **real submitter is always recorded
separately** in D1 and never written into a content file, since this repo is
public. **Julkaisujono** (`/fi/julkaisujono`) is where Toimitus looks that up —
the only screen showing approved and rejected submissions, which Hyväksynnät
filters out.

**See `YLEINEN_KYNA.md` for the full design and `INFRASTRUCTURE.md` for the
storage roadmap.**

---

## Authentication & access control

The custom admin (`/fi/yllapito`) is gated by a per-user IAM system. Sveltia
CMS at `/admin/` uses GitHub OAuth and is independent.

- **Login:** email + password at `/fi/yllapito`, returns a 30-day session cookie
- **Password recovery:** 3 security questions (2 of 3 correct to reset),
  at `/fi/palauta-salasana`
- **5 per-user permission flags** control which yllapito tabs render:
  `tarkista`, `lahetakuva`, `hallitse_galleriaa`, `hallitse_artikkeleita`,
  `admin_iam`. A user can have any combination; role (Editor/Admin) is
  cosmetic
- **Provisioning:** new users are created from the Käyttäjät tab (requires
  `admin_iam`) and activate via a one-time, 7-day link to `/fi/aseta-salasana`
- **Audit:** the Käyttäjät tab includes a recovery-attempt log (last 50
  attempts, success/fail, IP, timestamp)
- Backend lives in `functions/api/auth/*`; auth lib + schema bootstrap in
  `functions/_lib/auth.js` and `functions/api/auth/init.js`

The full design rationale is in [IAM_DESIGN.md](IAM_DESIGN.md). The
user-facing manual section is in [JULKAISIJAN_OHJEET.md](JULKAISIJAN_OHJEET.md)
§ Käyttäjätilit ja oikeudet. Operational details (env vars, seed flow,
backup) are in [DEPLOYMENT.md](DEPLOYMENT.md).

Mystery endpoints still accept a legacy `UPLOAD_PASSWORD` as a dual-mode
fallback during the rollout window. This will be removed in a follow-up
commit once IAM has been stable in production for 24–48h.

---

## Tunnista kuva — community mystery-photo identification

A two-sided feature: the public helps identify old motorsport photos, and the
admin curates the results.

### Public side

- Visitors browse mystery photos at `/fi/tunnistamatta`
- They suggest **per-field information** — year, people, location, plus free
  text — and comment on / upvote existing suggestions
- Once a photo is fully identified, it leaves the public mystery list
- The landing pages show a **"Tunnetko näitä kuvia? / Do you recognize any of
  these photos?" block** (`MysteryHelpBlock.astro`) with up to 6 random
  unidentified photos; it hides itself when none exist (see Design § Landing
  page layout)

### Admin side (`/fi/yllapito`)

- **Tarkista** — review suggestions, write canonical metadata per field; photo
  status auto-promotes (Uusi → Osittain tunnistettu → Tunnistettu)
- **Lähetä kuva** — upload new mystery photos; the browser generates a small
  thumbnail at upload time for the landing-page block
- **Hallitse galleriaa** — caption edits, move/delete photos, rename galleries
- One-click **Julkaise Galleriaan** moves an identified photo into a permanent
  gallery (see the pipeline below)

### Storage

- **Cloudflare D1** — photos table (incl. `thumb_data`) + comments table
- **GitHub repo** — `public/galleries/<slug>/` holds the image files; manifests
  live in `src/content/galleries/<slug>.json`

---

## Gallery publishing pipeline

When an admin clicks **Julkaise Galleriaan** on an identified mystery photo:

```
Admin clicks Julkaise
    ↓
functions/api/mystery/publish.js Worker:
  - Authenticates as the GitHub App "Photoandmoto Publisher"
  - Reads photo metadata from D1, builds the filename
  - Atomic GitHub commit: adds the image to public/galleries/<slug>/
  - Deletes the photo row + comments from D1
    ↓
.github/workflows/process-gallery-image.yml triggers
    ↓
scripts/generate-gallery-manifest.mjs --add <filename>:
  - 600px thumbnail (no watermark)
  - 1400px display version (© Photo & Moto watermark)
  - Updates src/content/galleries/<slug>.json (stamps added_at = today)
    ↓
Bot commits derivatives → Cloudflare deploys → photo appears in the gallery
```

~2 minutes, zero manual steps. The Action skips its own derivative commits via
a commit-message loop guard.

---

## Adding a gallery manually (bulk import)

```bash
# 1. Drop photos into the gallery folder
mkdir -p public/galleries/my-gallery
cp ~/photos/*.jpg public/galleries/my-gallery/

# 2. Generate thumbnails, display versions, and the manifest
npm run generate-gallery my-gallery

# 3. Preview, then deploy
npm run dev          # → http://localhost:4321/fi/galleria/my-gallery
git add . && git commit -m "Add my-gallery" && git push
```

`scripts/generate-gallery-manifest.mjs` has two modes:

| Mode | Command | Use case |
|---|---|---|
| Full rebuild | `npm run generate-gallery <slug>` | Bulk-import a folder of photos |
| Incremental | `npm run generate-gallery <slug> -- --add <file>` | One photo (used by the publish Action) |

Gallery categories (`international`, `finland`, `enduro`, `scramble`,
`black-white`) are derived from the slug. Current galleries: `international-70s`,
`international-80s`, `international-90s`, `suomi-70s`, `suomi-80s`, `suomi-90s`,
`suomi-20s`, `hyvinkaa-scramble`. Detailed photo-adding notes are in
[src/assets/galleries/README.md](src/assets/galleries/README.md).

**Gallery display order** on the Galleria index and the front-page rotating
hero is set by an explicit `GALLERY_ORDER` slug list, duplicated in
`src/pages/{fi/galleria,en/gallery}/index.astro` and both homepages. Galleries
not in the list fall to the end alphabetically. This exists because a plain
slug sort puts `suomi-20s` (the 2020s) before `suomi-70s`, whereas the 2020s
should read *after* the 1990s. Add new gallery slugs to that list in the
intended reading position.

**Filenames = captions.** The manifest caption is derived directly from the
source filename (extension stripped, `_` → space), so name files as you want
the caption to read, e.g. `Topi Terävä Monnin rata SM 125 2026.jpg`. Include
the year in each filename — the manifest sorts photos by the year parsed from
the caption. Finnish characters (`ä ö å`) survive the pipeline correctly; a
quick one-file test run before a large batch is still worth it.

---

## Gallery search

Two ways to find a specific photo, both driven by photo **captions** in the
gallery manifests:

- **Galleria search box** (`/fi/galleria`, `/en/gallery`) — searches captions
  across *all* galleries. Clicking a result opens that photo in a PhotoSwipe
  lightbox **in place** (no page navigation); the arrows cycle only the
  matched photos.
- **In-gallery filter** (`/fi/galleria/<slug>`) — filters the current gallery's
  grid as you type. Clicking a match opens the lightbox with the arrows scoped
  to just the filtered photos.

**How it's built.** `scripts/generate-site-index.mjs` writes
`public/data/gallery-search.json` — one entry per photo (caption, gallery,
thumb, display image, dimensions). The Galleria page fetches this file **only
when the user first searches**, so the page stays light regardless of archive
size. This runs as part of `npm run build`, so it regenerates automatically on
every Cloudflare deploy. Running `npm run dev` locally does **not** regenerate
it — run `node scripts/generate-site-index.mjs` once first if you're testing
gallery search against newly added photos locally.

Search quality depends entirely on captions: a photo with an empty caption is
not findable by name. Fill in captions when adding photos.

---

## Gallery new-photos chips

The Galleria index (`/fi/galleria`, `/en/gallery`) shows a chip strip between
the intro text and the search box:

- **Total chip** — total photos across all galleries + number of galleries.
  Always visible.
- **New-photos chips** — one per gallery with recent additions, e.g.
  `Suomi 70s · +3 uutta · 18.9.`, under a "UUSIA KUVIA / NEW PHOTOS" hint.
  Clicking a chip opens **only the new photos** in a PhotoSwipe lightbox
  (newest first); the chip's `href` to the gallery is the no-JS fallback.
- **Card badge** — the same `+N uutta · date` badge on the matching gallery
  card below (the card itself still opens the full gallery).
- New galleries are picked up automatically — no code change needed.

**How "new" is decided.** Each manifest image can carry
`added_at: "YYYY-MM-DD"` (Finnish time). **Every photo is new for 14 days
after its own date**, independently of other photos. The chip counts how many
of the gallery's photos are currently inside their window, dated by the newest
one. Example: 1 photo on 22.9 + 1 on 23.9 → `+2 · 23.9.` until 6.10,
`+1 · 23.9.` on 7.10, gone on 8.10. Continuous adding therefore never
inflates the count — it always means "added in the last 14 days". Photos
without `added_at` (everything added before 15.9.2026) are treated as old.

**Expiry is checked in the browser, not at build time.** The build only
pre-filters to photos new at build time; chips and badges are rendered
`hidden` and a small script recounts each photo's date on every page view,
relabels the count, and reveals only what's still new — so counts drop and
chips disappear on schedule even if the site isn't rebuilt. Don't move this
check to build time.

**Where `added_at` comes from.**

- **Publish pipeline / `--add` mode** — stamps today automatically; a re-run of
  the same file keeps its original date.
- **Full rebuild (`npm run generate-gallery <slug>`)** — keeps every existing
  date; only files not already in the manifest get today. A brand-new bulk
  gallery therefore shows as "+N new" for 14 days.
- **Manual** — add `"added_at": "YYYY-MM-DD"` to the image entry in
  `src/content/galleries/<slug>.json`.

Code: `src/lib/galleryNews.ts` (per-photo window, labels, `NEWS_WINDOW_DAYS`) and
`src/components/GalleryNewsStrip.astro` (chips, lightbox, expiry script). The
card badges are rendered in both gallery index pages — keep them in sync.

---

## Article search and paging

`/fi/aikakone` and `/en/time-machine` have an inline **keyword filter** and a
**Näytä lisää / Show more** button. Both operate on the cards already rendered
on the page — there is no fetch, no index file, and no dependency.

- **What it searches:** title, subtitle, category, tags. **Not article body
  text** — see below.
- **How it matches:** each card carries a pre-lowercased `data-search`
  attribute built at build time by `src/lib/articleSearch.ts`. Multi-word
  queries are AND-ed (`kawasaki 1979` needs both).
- **Paging:** 12 cards initially, +12 per click. 12 divides evenly into the
  4/3/2-column breakpoints, so the last row is never ragged.
- **Cards are hidden with a CSS class, never removed from the DOM.** This is
  load-bearing: the filter always searches the *full* set rather than just the
  visible page, and Google still sees every article link. If you ever switch to
  server-side pagination, the filter silently starts searching only the current
  page — which is worse than no filter, because a real article returns
  "no results".
- Sort order is unchanged (newest first), so the first 12 are the 12 newest.

**Why not body text.** It was built, measured, and reverted. Distilling each
article to its unique words still took `/fi/aikakone` from ~45 KB to 103 KB,
and 16 of 22 articles hit the truncation cap anyway — so most were only
*partly* searchable with no way for a reader to tell which. Raising the cap
fixed coverage but not the page weight, which grows with every article
published. Pagefind at `/fi/etsi` and `/en/search` already does full-text
properly — lazily-loaded chunked index, stemming, ranked results, zero cost to
pages that don't use it. Both filter boxes link to it for exactly this reason.
The full reasoning is recorded in the header of `src/lib/articleSearch.ts`.

**Known gap:** no accent folding — `hyvinkaa` does not match `Hyvinkää`.
Worth adding to `articleSearch.ts` if Finnish readers turn out to type without
umlauts.

The two pages are near-identical copies. **Keep them in sync** — only the
language strings and the Pagefind link differ.

---

## Social share links

Articles and galleries carry a script-free social share row (`ShareLinks.astro`)
at the foot of the content — WhatsApp, Facebook, X, and email. Deliberately
**no third-party SDKs, cookies, or JS**: each button is a plain `<a>` link to
the service's share URL (`wa.me`, `facebook.com/sharer`, `twitter.com/intent`,
`mailto:`), so it adds zero page weight and no tracking. Facebook and the others
pull the title/image from the page's existing Open Graph tags, so only the URL
is passed.

- One shared component, rendered from `ArticleLayout.astro` (articles) and both
  gallery `[slug]` pages. A `kind` prop switches the heading between
  "Jaa tämä juttu / Share this story" and "Jaa tämä galleria / Share this
  gallery"; the language comes from the existing `lang` prop.
- Applies to every existing and future article/gallery automatically — it's in
  the layout, not per-page.
- The desktop "Open app" interstitial (WhatsApp) and the Business/Messenger
  prompt are platform-side and unavoidable with any link-based share; they're
  one tap and don't appear for typical single-app mobile users.

---

## Race calendar

All races live in **`public/data/calendar.json`** (one top-level array, all
years together; past years stay as history). Each event:

```json
{ "date": "2027-03-07", "title": "…", "location": "Hyvinkää", "country": "fi",
  "category": "SM", "description": "Round 1" }
```

- **Edit in Sveltia:** `/admin/` → **Kalenteri** → Kilpailut (a single list,
  `root: true`). Saving commits to `main` and goes live in ~2 minutes, like
  articles. Order in the file doesn't matter; everything is sorted by date.
- **`category`** must be one of MXGP, MotoGP, AMA, SM, SML, Motocross, Enduro,
  Trial, Speedway, Supermoto, Ratakilpailu (circuit racing), Muu (sets the colour and the filter on `/fi/kalenteri`).
- **`country`** (optional) is an ISO code from `src/data/countries.ts`; it shows
  as a small flag (`public/flags/<code>.svg`, MIT `flag-icons`, 4:3) before the
  location. Real images, not emoji — Windows doesn't render emoji flags. To add
  a country: add it to `countries.ts`, to the Sveltia dropdown in
  `public/admin/config.yml`, and copy its SVG into `public/flags/`.
- **Shown on:** `/fi/kalenteri` (month grid, day details, month list; opens on
  the current month and year), and on both homepages — the "Tulevat kilpailut"
  section (next 5) and the right column under Lyhyesti (next 3). The homepage
  spots are built at deploy time and hide themselves when nothing is upcoming.
- There is no English calendar page; EN links go to `/fi/kalenteri`.

## Cookie consent and analytics

`src/components/CookieConsent.astro` is the single place where anything
consent-relevant happens. It renders from `BaseLayout.astro`, so it is on every
page, and it holds both language versions in one `strings` object.

**The banner offers two choices, and they differ in exactly one thing.**

| Choice | GA4 | Cloudflare Web Analytics |
|---|---|---|
| **Hyväksy kaikki** / Accept all | loaded | runs |
| **Vain välttämättömät** / Essential only | never loaded | runs |
| No choice made yet | never loaded | runs |

Cloudflare Web Analytics is cookieless and needs no consent, so it is outside
the gate by design. GA4 is the only thing the choice controls. That is why
declining appears to "do nothing" — there is one optional item, not a category
list. A third **Asetukset** button used to sit on the banner for a single
toggle; it was removed as noise. The settings modal still exists and is reached
from the footer **Evästeasetukset** link (any element with
`data-pm-cookie-open` opens it).

**Withdrawal actually withdraws.** Turning analytics off in the modal sets
GA's `ga-disable-<measurement-id>` window flag, deletes `_ga` and `_ga_*` across
the plausible cookie domains, and reloads. Without the reload an
already-initialised `gtag` keeps sending for the rest of the session, which
would make the opt-out cosmetic — don't remove it.

**What actually sets a cookie.** Less than the old copy claimed, and the
privacy pages were corrected to match:

| Cookie / key | Set by | Who gets it |
|---|---|---|
| `_ga`, `_ga_*` | GA4, after consent | consenting visitors |
| `pm_session` | `functions/api/auth/login.js` | logged-in editors/contributors only |
| `pm_cookie_consent` | the consent component | **localStorage, not a cookie** |

Language is a URL path segment, not a preference cookie. So a logged-out
visitor who declines analytics receives **no cookies at all**.

**Verifying after any change to this component** — DevTools → Network,
filter `google`, delete `pm_cookie_consent` from Application → Local storage,
hard-reload between each case:

1. No choice made → zero requests
2. Click **Vain välttämättömät** → still zero, and zero again after a reload
3. Click **Hyväksy kaikki** → `gtag/js?id=G-9Y0PEJY0XG` appears, `_ga` is set
4. Reopen the modal, untick analytics, save → page reloads, `_ga` is gone

Filter on `cloudflareinsights` instead to confirm the beacon fires regardless
of the choice. Note that ad/tracker blockers neuter both beacons locally — a
204 with 0 bytes means your browser blocked it, not that the site is broken.

User-facing wording lives in three places and must agree: this component,
`src/pages/fi/tietosuojaseloste.astro`, and
`src/pages/en/privacy-policy.astro`. Change one, change all three.

---

## GitHub Actions

All workflows are in `.github/workflows/` and documented in
[DEPLOYMENT.md § GitHub Actions reference](DEPLOYMENT.md):

| Workflow | Purpose |
|---|---|
| `compress-article-images.yml` | Resize/re-encode oversized article images (≥5% saving required; retries push on race) |
| `generate-og-images.yml` | Per-article 1200×630 branded social cards |
| `check-links.yml` | Scan article markdown for broken external links |
| `process-gallery-image.yml` | Gallery thumbnail/display derivative generation (retries push with rebase on race) |
| `auto-promote-deletions.yml` | Auto-merge `dev → main` when an article is deleted |
| `mxgp-scraper.yml` | Refresh MXGP results data |
| `scramble-scrape.yml` | Hyvinkää Scramble 2026 entry counts, twice daily (temporary — retire after 30.8.2026) |

---

## Project structure

```
.github/workflows/      GitHub Actions
functions/
  api/
    mystery/            Mystery-photo + gallery endpoints, D1-backed
    auth/               IAM endpoints (login, logout, users, init, etc.)
    submit-article.js   Contributor article submission → GitHub commit + email
    generate-article.js Pikauutinen: Gemini → draft commit + email
    submit-pikauutinen.js  Pikauutinen review-stage: commit + email
    submissions.js      Hyväksynnät (Phase 3): list + reject submissions
    request-access.js   Access-request flow step 1
    verify-access-request.js  Access-request flow step 2
    deploy.js           Julkaise tuotantoon — fires DEPLOY_HOOK_PRODUCTION
  _lib/auth.js          Auth lib: requireAuth, session helpers, shared utils
  oauth/                GitHub OAuth proxy for Sveltia login
public/
  admin/                Sveltia CMS — config.yml, branding.css
  images/               Article + contributor images
  galleries/<slug>/     Gallery images + generated thumbs/ and display/
  og/                   Auto-generated social cards
  data/site-index.json  Generated search index (build artifact)
  data/gallery-search.json  Generated per-photo gallery search index (build artifact)
scripts/
  generate-gallery-manifest.mjs   Sharp pipeline + gallery manifest
  generate-site-index.mjs         Search index builder (also writes gallery-search.json)
  generate-llms.mjs               llms.txt generator
  generate-og-image.mjs           OG card compositor
  check-links.mjs                 Link checker
  compress-article-images.mjs     Image compressor
src/
  lib/
    articleSearch.ts    Build-time keyword blob for the article-listing filter
    galleryNews.ts      "New photos" per-photo 14-day window logic for the Galleria index
    tickerItems.ts      "Nyt luetuimmat" ticker source (8 newest articles)
  data/
    podcastEpisodes.ts  Podcast episode list (podcast page + homepage)
    featuredVideo.ts    YouTube videos for the gallery-band video card
  content/
    articles/{fi,en}/   Markdown articles
    pikauutiset/{fi,en}/  AI-generated news flashes (Lyhyesti / In Brief)
    galleries/          Gallery manifests (JSON)
    categories/         Article categories (JSON)
  content.config.ts     Content collection schemas (Zod)
  pages/
    fi/
      yllapito.astro    Toimitus — custom admin (mystery photos, galleries, editorial)
      toimitus.astro    Toimituskeskus — contributor + editorial hub
      julkaisujono.astro  Submission history (who submitted what, any status)
      scramble-2026.astro Scramble entry stats (temporary, self-hides after the event)
      yleinen-kyna.astro  Avustajat — contributor tools
      pikauutiset.astro   Public Lyhyesti feed (EN counterpart: pages/en/in-brief.astro)
      app.astro         PWA — standalone Avustajan sovellus (/fi/app/)
      avustajan-ohjekirja.astro  Public contributor guide
  scripts/
    idle-timeout.js     Idle auto-logout (30 min) for gated pages
  layouts/              BaseLayout, ArticleLayout
  components/           Shared components (homepage: NewsFront, GalleryBand,
                        UpcomingRaces, MysteryHelpBlock)
  i18n/                 UI translations
  styles/               brand.css, global.css, components.css
astro.config.mjs
DEPLOYMENT.md           Deployment + operations guide
YLEINEN_KYNA.md         Contributor + editorial system design
INFRASTRUCTURE.md       Storage + infrastructure strategy
```

---

## Design

The visual identity is bold, photo-first, and deliberately high-contrast — a
motorsport-magazine feel. Design tokens (colours, type scale, spacing, radii,
shadows) live in `src/styles/brand.css`; shared component styles in
`components.css`; base/reset and the global link + focus rules in `global.css`.

### Brand

- **Primary:** `--brand-primary` `#ff9900` (orange) — used for the logo, fills,
  borders, and large headings. **Not** for small text on light backgrounds
  (see Accessibility below).
- **Secondary:** black `#000` / near-black `#0e0e0e` for dark bands and the header.
- **Type:** Montserrat throughout (`--font-headline` / `--font-body`),
  JetBrains Mono for monospace. Headings and nav are uppercase.

### Masthead and hero

The header is three black bands: the logo row, the main menu bar, and the
"NYT LUETUIMMAT / TRENDING NOW" ticker. Only the menu bar is sticky (see
Sticky main menu below). `PHOTO & MOTO` (orange, weight 900) is the
dominant element, left-aligned, with the date/clock (`HeaderClock.astro`) on
the right of the same row. There is no visible tagline or hero band on the
homepages (the page `<h1>` is screen-reader only). The header is a shared
component, so masthead changes apply site-wide. (A centred newspaper masthead
with a tagline was tried in Dec 2026 and reverted.)

### Sticky main menu

All pages using `BaseLayout` share `Header.astro`. On scroll, the logo row
and the ticker scroll away normally; only the black menu bar
(`.header-nav-row`, `#headerNavRow`) sticks to the top.

- **Why it sticks for the whole page:** `.site-header` is `display: contents`,
  so the three bands are flow children of `<body>` and the menu bar's sticky
  containing block is the full page, not the `<header>`. Keep it that way; a
  real box on `<header>` would make the bar stop sticking after the header.
- **Compact wordmark:** a small `PHOTO & MOTO` link (`.nav-wordmark`, #ff9900,
  18px) at the left of the bar fades in once the big logo row has left the
  viewport and fades out again at the top. It is toggled by an
  **IntersectionObserver** on `.header-logo-row` that sets `.is-stuck` on the
  bar. No scroll listeners. While faded out it is `visibility: hidden`, so
  it is out of the tab order and the accessibility tree.
- **No reserved space (desktop, Dec 2026):** on the desktop bar the wordmark
  is `position: absolute` in the page margin just left of the content
  (`right: 100%` of the container), so ETUSIVU starts at the container's left
  edge, lined up with the ticker's NYT LUETUIMMAT label, and the links never
  move. Only its opacity animates. (Animating its width once made all six
  links slide ~184px at once, which read as a jump; the earlier fix reserved
  its width, which left an empty ~160px gap before ETUSIVU.)
- **Desktop menu vs menu button:** the desktop links show from **1000px**; below
  that (≤ 999px) the bar switches to the menu button. The gap between links is
  fluid, `clamp(8px, 7.5vw - 64px, 32px)`: 32px at ≥ 1280px (unchanged look),
  shrinking linearly to 8px at 960px. Font size and link padding never change.
  The breakpoint comes from measurement: the FI row (the wider language) needs
  692px of links + 5 gaps + 216px (row gap, search, FI/EN, container padding),
  i.e. 948px at the 8px minimum; 1000px leaves room for a 17px Windows
  scrollbar plus ~20px spare. EN needs ~50px less. Re-measure if menu labels
  change (see Backlog § Main menu overflow — fixed).
- **Where the wordmark shows:** at **≥ 1760px** (enough page margin for it
  beside the 1360px container) and on the **menu-button bar (360–999px)**. At
  1000–1759px it is `display: none`; below 360px it is left out because menu
  button + wordmark + search + FI/EN don't fit. The bar still sticks in all
  ranges.
- **Menu-button bar (≤ 999px):** a slim 44px bar with the menu button, the wordmark
  (16px; 14px below 375px), search, and FI/EN. The menu button is
  `flex: none` so the wordmark's reserved space can never squeeze it. The
  mobile menu panel (`#mobileNav`) lives **inside** the sticky bar
  (`position: absolute; top: 100%`, max-height `100vh − --sticky-nav-h`), so it
  always opens directly under the bar at any scroll position.
- **Anchor links:** `--sticky-nav-h` (48px; 44px at ≤ 999px) is defined on
  `html` in `global.css`, and `html { scroll-padding-top: var(--sticky-nav-h) }`
  makes every `#anchor` jump stop below the bar. Use the variable for anything
  else that must clear the bar.
- **`body { overflow-x: clip }`** (with `hidden` as the fallback for old
  browsers): `overflow-x: hidden` can turn `<body>` into a scroll container,
  and a sticky element then sticks to that container instead of the viewport,
  i.e. not at all. `clip` still prevents sideways scrolling without creating
  a scroll container. Don't change it back to `hidden`.
- Sticky elements inside their own scroll box are unaffected. Example: the
  `/fi/tilastot` table header sticks at `top: 0` inside `.st-tbl-scroll`
  (max-height 500px). Don't offset it by `--sticky-nav-h`, which would leave
  a gap inside the box.

### z-index scale

Keep new layers inside these bands so overlays stack predictably:

| Layer | z-index | Where |
|---|---|---|
| Page content (local stacking, e.g. sticky table headers) | 1–10 | various |
| MUUTA dropdown | 100 | `Header.astro` (inside the bar's stacking context) |
| **Sticky main menu bar** | **500** | `Header.astro` `.header-nav-row` |
| Floating podcast player | 800 | `fi/index.astro` `.pod-bar` |
| Video pop-up | top layer | `GalleryBand.astro` `<dialog>` (`showModal()`, above every z-index) |
| Photo viewers / modals (Tunnista kuva, ylläpito) | 1000–2000 | `.overlay` 1000, `.kt-modal` 1500, `.photo-viewer` 2000 |
| Cookie banner / settings | 9000+ | `CookieConsent.astro` (9000, 9500) |
| Gallery lightbox (PhotoSwipe default) | 100000 | PhotoSwipe `.pswp` |

The menu bar sits above page content but below every viewer, modal and the
cookie banner, so those all cover it when open.

### Accessibility conventions

The site targets WCAG 2 AA. A few standing rules — follow these when adding
UI so the Lighthouse Accessibility score (currently 100) doesn't regress:

- **Contrast ≥ 4.5:1** for normal text, ≥ 3:1 for large text and focus rings.
  Bright `#ff9900` fails on light backgrounds (~2:1), so small orange text
  uses the darker amber **`#A85D00`** (~5:1 on white) instead. Category chips
  on bright fills use **black** text, not white, to clear the threshold.
- **Keyboard focus:** a global `:focus-visible` amber ring (`#A85D00`,
  visible on both light and dark backgrounds) is defined once in `global.css`
  and applies to every interactive element. Don't suppress outlines per-component.
- **Links are not signalled by colour alone** (WCAG 1.4.1): in-article body
  links are underlined as well as coloured.
- Interactive elements have visible hover **and** focus states; `aria-hidden`
  containers (e.g. the closed mobile nav) keep their descendants out of the
  tab order.

### Landing page layout

Applies to both `/fi` and `/en` (`src/pages/{fi,en}/index.astro`; the shared
rules are duplicated in each page's `<style>`). Newspaper-style layout since
Dec 2026. Top to bottom:

1. **Front grid** (`NewsFront.astro`): lead story (newest article, big image +
   headline + subtitle, then its opening paragraphs in two columns that fade
   out, and "Lue koko juttu →") | stack of articles 2–4, all three as the same
   card (16:9 photo on top, category, headline, date; no subtitles) | right
   column with the
   **Lyhyesti / In Brief** box (5 newest pikauutiset, black, each item links to
   its own card) and under it the **next 3 races** from
   `public/data/calendar.json` (hidden when none are upcoming). Under the middle
   and right columns (spanning both), an orange-bordered **"Tunnetko tämän
   kuvan?"** box links to the identify page; it is always shown.
2. **Aikakone / Time Machine row** (`NewsFront.astro`): articles 5–8 as cards
   (3:2 photo, category, headline, date).
   Each article appears once on the page; everything is ordered by date only.
   Category labels: `/fi` shows the Finnish `label` from the `categories`
   collection, `/en` the English `name`.
3. **Tulevat kilpailut** (`UpcomingRaces.astro`): next 5 races; hides itself
   when the calendar has none (built at deploy time).
4. **Galleria band** (`GalleryBand.astro`): see Front-page gallery band below.
5. **Podcast** (FI only): see Podcast row and player below.
6. **Tunnetko näitä kuvia?** (`MysteryHelpBlock.astro`): 6 thumbnails, hides
   itself when no photos are waiting. Independent of the calendar.
7. **Ota yhteyttä**: three black cards.

Rhythm and style:

- **Sections are white**; the Galleria band is the one black full-bleed band.
  Header and footer stay black.
- **Dividers:** every section after the first opens with a **3px `#141414`
  rule** the width of the content container, with the uppercase heading 12px
  below it, drawn as `main > .section ~ .section > .container::before`. The
  selector uses `~`, not `+`, because `MysteryHelpBlock` is followed by its
  inline `<script>`. `UpcomingRaces` and `MysteryHelpBlock` carry `.section`
  to join this rhythm.
- **Spacing:** sections have 48px (`--space-6`) vertical padding, later ones no
  top padding. The front grid sits 32px (`--space-4`) below the header.
- **Headings** are uppercase, weight 900; subheadings 1rem / 500, grey.
- **Square corners** on cards and thumbnails (pills and round play buttons
  excepted).
- Small orange text on white uses the amber `#A85D00` (see Accessibility).
- **Category labels** in the front grid and the Aikakone row are amber
  uppercase text (`.nf-kicker`, `.nf-chip`), not filled tags.

**Phones (≤ 760px, `NewsFront.astro`).** Desktop is unchanged by these rules;
they keep the first section to about 1.5 screens:

- **Lead:** the opening-paragraph excerpt is hidden (on a phone it reads as a
  repeat of the subtitle); subtitle clamped to 3 lines; "Lue koko juttu →"
  sits right under the date.
- **Articles 2–4 and the Aikakone row:** compact rows: 104px 4:3 photo left;
  category, headline and date right; thin line between rows.
- **Hidden:** the 3-race list and the "Tunnetko tämän kuvan?" box in the front
  grid, because the full Tulevat kilpailut and Tunnetko näitä kuvia? sections
  follow further down.
- **Lyhyesti / In Brief:** 3 newest items (5 on desktop).

**Hover effects** in `NewsFront.astro` (headline colour, photo zoom, box
background) sit inside `@media (hover: hover)`, so they only apply with a
mouse: on touch screens a tap counts as hover and the effect stayed stuck.

### Section "see all" links

The section CTAs (Kaikki artikkelit, Koko kalenteri, Kaikki galleriat, Kaikki
jaksot, Auta tunnistamaan, and their EN versions) are **filled pills**:
background `#ff9900` (`--brand-primary`), text `#141414`, no border, darkening
on hover to **`--brand-primary-hover` `#e68a00`** (defined in `brand.css`).
Near-black on orange is ~8.6:1, so it passes AA as small text. The style lives
on `.section-all-link` (both homepages), `.nf-pill` (`NewsFront.astro`),
`.gb-pill` (`GalleryBand.astro`), `.upcoming-all` (`UpcomingRaces.astro`) and
`.mhb-cta` (`MysteryHelpBlock.astro`).

### Front-page gallery band

`GalleryBand.astro`: one big tile + six small ones (a 2fr + 3 × 1fr grid,
two rows). Five small tiles are galleries; the first small tile, right next to
the big one, is the **video card** (see below). The gallery tiles rotate
through **all** galleries (fed the full `GALLERY_ORDER` set from the page).

- **Order:** the gallery with the most recently added photo (newest
  `images[].added_at`) starts in the big tile; the rest follow `GALLERY_ORDER`.
- **Rotation:** every **5 s** one tile (big, then the small ones in turn)
  fades to the next gallery in the queue, so the band never flips at once.
- **Pauses** while the pointer or keyboard focus is in the band, while it is
  off screen or the tab is hidden; **never runs** with
  `prefers-reduced-motion`. The next image is preloaded one step ahead.
- **Images:** covers are 600px thumbs; the big tile uses the 1400px
  `display/…_display.jpg` version of the same photo (derived from the cover
  path). Small tiles keep the thumb.
- Not a `.section` (that rule paints sections white); it carries its own 48px
  bottom margin.

**Video card** (Dec 2026). Videos live in **`src/data/featuredVideo.ts`**
(`id` = the 11 characters after `youtu.be/`, without the `?si=` tracking part;
`title` FI/EN, kept short — the tile fits about two lines; `thumb`). An empty
list hides the card and the band shows one more gallery instead.

- **Thumbnails are our own copies** in `public/images/video/<id>.jpg`, so the
  page makes **no request to YouTube until someone presses play**. To add a
  video, save its thumbnail first (PowerShell, in the project folder):
  `Invoke-WebRequest "https://i.ytimg.com/vi/<id>/maxresdefault.jpg" -OutFile "public\images\video\<id>.jpg"`
  (use `hqdefault.jpg` if `maxresdefault` doesn't exist).
- **Rotation:** the card cycles through the list every **8 s**, separately from
  the gallery tiles, with the same pauses (hover/focus, off screen, hidden tab,
  pop-up open) and never with `prefers-reduced-motion`.
- **Click:** opens a pop-up (native `<dialog>`, top layer) and only then
  inserts the player from `youtube-nocookie.com` (privacy-enhanced mode),
  autoplay with sound (the click is the user gesture; the iframe gets
  `allow="autoplay"`). Under the player: "Katso YouTubessa →" and **"Katso
  myös / Watch also"** with the other videos; clicking one switches the player
  in place.
- **Closing:** "Sulje ✕ / Close ✕", Esc, or a click on the backdrop. The
  player is removed, which stops the video, and focus returns to the card.
- **Privacy:** both privacy pages (`fi/tietosuojaseloste.astro`,
  `en/privacy-policy.astro`) have a "YouTube-video / YouTube video" paragraph
  saying exactly this. Keep them in step if the behaviour changes.

### Podcast row and player

FI homepage only. Episodes live in **`src/data/podcastEpisodes.ts`**, shared
with `/fi/podcast`. Add new episodes at the **end** of the list: the position
is the episode number and the `/fi/podcast#ep-<index>` anchor. Fields: `title`,
`description` (podcast page), `short` (homepage card line), `file` (mp3 in
`public/audio/`) and optional `image` (homepage card; without it the card shows
a microphone tile). Danny "Magoo" Chandler uses the generated tile
`public/images/podcast-magoo.jpg`.

- **Row:** 4 cards, newest first; the rest rotate in, one card every **7 s**.
  Rotation pauses while an episode is playing, on hover/focus, off screen or in
  a hidden tab, never runs with `prefers-reduced-motion`, and never swaps the
  card loaded in the player.
- **Playback:** the round ▶ on a card plays that episode **on the homepage**
  (one shared `<audio>`); the picture and title still link to `/fi/podcast`.
- **Floating player** (`.pod-bar`): a 440px tile in the bottom-right corner on
  desktop (picture, title, play/pause, seek, mute + volume, close); a slim
  full-width strip with safe-area padding on phones (≤ 600px), where `body`
  gets matching bottom padding while it is open. The volume slider is hidden on
  touch devices (iOS ignores `audio.volume`); the level is remembered in
  `localStorage` (`pm_pod_volume`).

### Ticker

"NYT LUETUIMMAT / TRENDING NOW" shows the **8 newest articles**
(`src/lib/tickerItems.ts`). Pikauutiset were removed from it so the same
headlines don't appear twice above the fold (they are in the Lyhyesti box).

---

## Tech stack

- **Framework:** Astro 6.2 (static output), TypeScript strict mode
- **Content:** Astro content collections, Zod-validated
- **CMS:** Sveltia CMS (git-based) for articles
- **Gallery viewer:** PhotoSwipe 5
- **Image processing:** Sharp (libvips)
- **Search:** Pagefind (static full-text index) for site-wide keyword search;
  a separate per-photo gallery search (`data/gallery-search.json`, generated at
  build) powers the Galleria search box and each gallery's filter, opening
  results directly in a PhotoSwipe lightbox scoped to the matches; plus a
  build-time metadata filter on the article listings (`src/lib/articleSearch.ts`)
- **Server-side:** Cloudflare Pages Functions (Workers runtime)
- **Database:** Cloudflare D1 (edge SQLite) — IAM, submissions, mystery photos + comments
- **Image storage:** Cloudflare R2 — bucket `photoandmoto-uploads` exists; migration from repo planned (see `INFRASTRUCTURE.md`)
- **Transactional email:** Resend — access requests, provisioning, submission notifications, rejection emails
- **AI:** Gemini API (`gemini-2.5-flash`, **retiring Oct 2026 — see Backlog**) — pikauutinen generation (`generate-article.js`: JSON mode on, `maxOutputTokens: 8192`, 50 req/IP/hour). The Gemini-based AI-haku site search (`/fi/haku`, `search.js`) was removed in Dec 2026; `/fi/haku` and `/en/haku` 301 to the Pagefind search
- **Auth:** GitHub OAuth (Sveltia login); GitHub App + in-Worker JWT (publish pipeline); custom IAM (contributors/editors)
- **CI/CD:** GitHub Actions + Cloudflare Pages auto-deploy
- **Languages:** Finnish (`fi`), English (`en`)

---

## Deployment

Automatic via Cloudflare Pages. Two environments:

| Branch | Cloudflare project | URL | D1 database |
|---|---|---|---|
| `main` | photoandmoto | www.photoandmoto.fi | photoandmoto-community |
| `dev` | photoandmoto-staging | photoandmoto-staging.pages.dev | photoandmoto-community-dev |

Working rule: developer *code* changes go to `dev` first → verified on staging
→ PR `dev → main` promotes to production. Sveltia CMS content edits are an
exception and commit straight to `main` (see § Editing content above). Full
setup, secrets, and troubleshooting are in [DEPLOYMENT.md](DEPLOYMENT.md).

### D1 schema

`functions/api/mystery/init.js` bootstraps the schema idempotently on first
request. Reference:

> **Note.** `init.js` only creates tables that do not already exist — it does not
> migrate them, and there is no migration tooling here. Columns added after a
> table's first creation are applied by hand per environment, and must reach
> production **before** the code that writes to them. See *Manual schema
> additions* in `DEPLOYMENT.md`. Applied so far:
> `ALTER TABLE submissions ADD COLUMN published_as TEXT;`

```sql
CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL,
  content_type TEXT DEFAULT 'image/jpeg',
  image_data TEXT NOT NULL,            -- base64-encoded image bytes
  uploader_name TEXT NOT NULL,
  year_estimate TEXT DEFAULT '',
  people TEXT DEFAULT '',
  location_notes TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  status TEXT DEFAULT 'new',           -- 'new' | 'partial' | 'identified'
  created_at TEXT DEFAULT (datetime('now')),
  published_to_gallery_at TEXT DEFAULT NULL,
  thumb_data TEXT DEFAULT NULL         -- base64 JPEG for landing-page block
);

CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  photo_id INTEGER NOT NULL,
  parent_id INTEGER,
  author_name TEXT,
  content TEXT NOT NULL,
  field_type TEXT,                     -- 'year' | 'people' | 'location' | 'notes' | 'general'
  upvotes INTEGER DEFAULT 0,
  downvotes INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (photo_id) REFERENCES photos(id)
);

CREATE INDEX IF NOT EXISTS idx_comments_photo ON comments(photo_id);
CREATE INDEX IF NOT EXISTS idx_photos_status ON photos(status);
```

`functions/api/auth/init.js` bootstraps the IAM schema idempotently on first
request. Key tables:

| Table | Purpose |
|---|---|
| `users` | IAM accounts — roles (`admin`, `editor`, `avustaja`), permissions, password hashes |
| `sessions` | Auth cookies — SHA-256 of raw session ID; includes `expires_at`, `user_agent`, `ip` |
| `provisioning_tokens` | One-time invite-acceptance + password-reset tokens (stored as SHA-256 hash) |
| `login_attempts` | Rate-limit source of truth for login; nullable `user_id` to log unknown-email attempts |
| `recovery_attempts` | Same for password recovery |
| `access_requests` | Avustaja access-request flow — `verified`, `handled`, `rejection_reason` |
| `submissions` | Phase 3 editorial queue — `type` (artikkeli/pikauutinen), `status` (odottaa/julkaistu/hylatty), consent audit columns |
| `photo_submissions` | Permanent audit trail for Avustaja photo uploads — consent snapshot + review outcome |

---

## SEO and structured data

Full structured-data SEO is baked into the layouts — new articles and galleries
pick it up automatically, no per-page work.

Every page gets: per-page title + meta description, canonical URL, hreflang
`fi`/`en`/`x-default` alternates, Open Graph + Twitter tags, JSON-LD
Organization + WebSite schema, and GA4 (`G-9Y0PEJY0XG`) — loaded by
`CookieConsent.astro` **only after the visitor consents to analytics**, not
from `BaseLayout.astro`. Analytics therefore undercount relative to Search
Console by design.

**Brand name variants.** Both JSON-LD nodes carry an `alternateName` list
(`Photo and Moto`, `PhotoandMoto`, `Photo&Moto`, plus lowercase forms). Google
treats `photo&moto` and `photoandmoto` as unambiguous navigational queries and
ranks the site first, but reads the spaced-out `photo and moto` as a generic
informational phrase about motorcycle photography, where competitors outrank
us. `alternateName` is a hint towards resolving that, not a fix — brand-entity
recognition is driven mainly by external mentions and links. A `sameAs` array
is the stronger signal and is **not yet present**: add one once official social
profiles exist.

Article pages additionally get JSON-LD Article schema and use the
auto-generated OG card (`public/og/<slug>-<lang>.jpg`) as `og:image`.

Sitemap (`sitemap-index.xml`) is generated each build by `@astrojs/sitemap`
with hreflang alternates. `public/robots.txt` points to it; `public/_redirects`
handles `/` → `/fi`.

---

## Backlog

Tracked work that's not blocking but worth picking up in future sessions.
Listed in rough priority order.

### Gemini 2.5 retirement — migrate off `gemini-2.5-flash`

Google is retiring the Gemini 2.5 models in October 2026 (verify the date on
Google's deprecations page); new keys already get 404 "no longer available to
new users" for `gemini-2.5-flash`. **Not started.** Files that use it:

- `functions/api/generate-article.js` — pikauutinen generation
- `scripts/scrape-mxgp.py` — scheduled MXGP scraper (GitHub Actions secret
  `GEMINI_API_KEY`); would fail quietly and leave the data stale
- `test_gemini.py` — local test script

Plan: pick a current model (e.g. `gemini-3.5-flash` / `-flash-lite`), check the
`thinkingBudget` and JSON-schema settings per model family, test on staging
(generate a pikauutinen, run the scraper manually), then promote.
Sveltia's built-in Translate is not affected on Sveltia ≥ 0.172.3 (now 0.256.1).
Details: `DEPLOYMENT.md` § Backlog.

### Phase 3 — Hyväksynnät (editorial review queue) ✅ built on staging

`submissions` table in D1, `functions/api/submissions.js` (list + reject),
Hyväksynnät card in Toimitus (gated by `hallitse_artikkeleita`). Rejection
deletes the draft `.md` via GitHub App and emails the author via Resend.
Pending final production test.

### Phase D — Admin gallery management

The existing `Hallitse galleriaa` tab covers caption edits, moves, deletes,
and rename. Still missing: photo reordering within a gallery, deleting an
entire gallery. Estimated: half a session.

### Phase E — Storage and cost ops

The current model commits original-resolution images to the GitHub repo. Fine
at the current scale (~600 photos), but will become awkward as the archive
grows past ~3 GB. Followups:

- Decide on an original-image archive strategy (Cloudflare R2? Backblaze B2?
  offline cold storage?) once repo size becomes a concern
- Add basic D1 growth monitoring (count rows, total bytes per table) — useful
  before any large bulk-imports
- One-shot cleanup endpoint to remove old `field_type='general'` rows in
  `comments` (legacy data from before per-field suggestions)

### Main menu overflow — ✅ fixed (Nov 2026)

Was: between 769px and ~1045px (FI; EN from ~950px down) the desktop menu row
was wider than the screen and pushed search and FI/EN off the right edge
(20px at 1024px, 144px at 900px, 244px at 800px). At 320px the mobile bar also
cut FI/EN by 12px.

Fix (`Header.astro`, `global.css`): fluid link gap
`clamp(8px, 7.5vw - 64px, 32px)` (unchanged at ≥ 1280px), the menu-button
breakpoint moved from 768px to **999px** (desktop menu from 1000px, chosen
from the measured 948px FI minimum plus scrollbar and margin), and the sticky
wordmark is left out below 360px. Verified every 10px from 320px to 1920px,
FI and EN: no row overflow, search and FI/EN always fully on screen. See
Design § Sticky main menu for the numbers.

### Generated `site-index.json` / `gallery-search.json` show as modified on every checkout

`public/data/site-index.json` and `public/data/gallery-search.json` are build
artifacts (regenerated by `scripts/generate-site-index.mjs`) but committed to
the repo. Every `git checkout` between branches shows them as locally modified,
which is noisy and occasionally causes confusion. Two options: add to
`.gitignore` (relies on Cloudflare regenerating on every build) or move them to
a `dist`-only path. Low priority — just clutter.

### Scramble 2026 entry stats — frozen

The `scramble-scrape.yml` workflow was removed (Sep 2026) after repeated job
failures. `public/data/scramble-2026.json` is now static — the counts shown on
`/fi/scramble-2026` reflect the last successful scrape and will not update.
`scripts/scrape-scramble.mjs` is still in the repo and can be run manually
(`node scripts/scrape-scramble.mjs`) if a refresh is ever wanted. The old
workflow file is recoverable from git history if the automation is revived.

---

## License

© 2026 Photo & Moto — All rights reserved.
