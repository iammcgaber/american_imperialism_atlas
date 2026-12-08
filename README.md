# Atlas of American Imperialism

An interactive, client-side atlas of American military interventions and political interference
around the world. Click a country to see a timeline of documented events, each with sources,
further reading and video.

It is a static single-page app: content lives as Markdown files in this repository, gets indexed at
build time, and loads per country on demand. There is no server or database.

**Stack:** Vue 3, Vite, PrimeVue 5 (Aura theme), Tailwind CSS 4 with `tailwindcss-primeui`, Pinia,
Vue Router, Leaflet, Vitest. Package manager: pnpm.

## Local development

### Prerequisites

- **Node.js 22.12 or newer** (`.nvmrc` pins 24; run `nvm use` or `fnm use`).
- **pnpm**, at the version pinned in `package.json` (`packageManager`). The simplest way is Corepack,
  which ships with Node:

  ```sh
  corepack enable
  ```

  After that, `pnpm` in this folder always uses the pinned version.

### First run

```sh
pnpm install
cp .env.example .env.local   # then paste your PrimeUI license key into it
pnpm dev                     # http://localhost:5173
```

Without a license key the app still runs, but PrimeVue may show a license notice.

### Everyday commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Dev server with hot reload. Editing a file in `content/` reloads the page with the new data. |
| `pnpm test` | Vitest in watch mode. `pnpm test:run` runs once. |
| `pnpm test:e2e` | Browser tests against the production build: axe accessibility scans (WCAG 2.2 AA, light and dark, desktop and phone) and smoke tests of the main pages. Run `pnpm exec playwright install chromium` once first. |
| `pnpm typecheck` | Type-checks the app and build tooling with `vue-tsc`. |
| `pnpm build` | Type-checks, then builds the static site into `dist/`. |
| `pnpm preview` | Serves `dist/` locally to check the production build. |
| `pnpm content:check` | Validates every entry in `content/` against the schema and citation rules. |
| `pnpm geo:build <110m> <50m>` | Regenerates the map boundaries and small-country points (see `scripts/build-geo.mjs`). |

Recommended editor setup: VS Code with the Vue (Official) extension (`.vscode/extensions.json`).

## How it fits together

```
content/interventions/*.md   One Markdown file per intervention (YAML frontmatter + body)
content/quiz/*.md            One Markdown file per quiz question (choices + cited explanation)
content/bases/*.md           One Markdown file per U.S. military base abroad (the map's bases layer)
build/content-plugin.ts      Vite plugin: parses frontmatter at build time, builds the index
public/geo/                  Country boundaries (Natural Earth), fetched at runtime
src/data/content.ts          The only module that reads content: index, per-country loading
src/stores/atlas.ts          Pinia store: counts per country, cache of loaded countries
src/router/index.ts          Routes and URL rules
src/components/AtlasMap.vue  Leaflet choropleth, emits the clicked country
src/components/CountryDrawer.vue  Drawer with a Timeline of the country's interventions
src/components/CountrySelect.vue  Searchable, keyboard-accessible country picker
src/components/BaseDetail.vue     Details of a base picked on the map
src/data/map-layers.ts       Optional point layers (bases), switched on in the map key
src/composables/useMapLayers.ts  Which layers are on and which point is open, kept in the URL
src/views/QuizView.vue       /quiz: multiple choice questions, nothing stored between visits
```

- **Index vs. details.** `virtual:atlas-index` is generated at build time from the frontmatter of every
  file (id, title, countries, dates, types). The map uses it to shade countries. Each file also
  becomes its own small JS chunk, loaded only when someone opens that country.
- **Shareable URLs.** Countries use ISO 3166-1 alpha-2 codes:
  - `/country/IR` opens Iran's timeline.
  - `/country/IR/iran-1953-coup` opens it and highlights that event.
  - Lowercase codes redirect to uppercase. A global router guard checks every navigation
    (including back/forward): unknown codes, events that don't exist and events that belong to a
    different country all show the 404 page.
  - Supported codes are listed in `src/data/countries.ts`: the 249 ISO codes plus `XK` (Kosovo).
    Historical codes (SU, YU, DD) are not used; entries are filed under present-day countries.
- **Content ids.** Each file's `id` must equal its file name (`iran-1953-coup.md` → `id: iran-1953-coup`).
  A missing, mismatched or duplicate id fails the build and shows an error in `pnpm dev`.
- **Finding a country without the map.** The searchable "Find a country" selector in the header lists
  every supported country with its entry count. It works with the keyboard and screen readers, and
  reaches countries too small for the map.
- **Map.** No tile server: countries are drawn from GeoJSON on a plain background, so the map needs no
  API key and has no third-party tile terms. The 1:110m boundaries leave out some small states (Grenada,
  Singapore, Malta, most of the Caribbean and Pacific) and draw others too small to click, so those get a
  marker at Natural Earth's label point instead (`public/geo/small-countries.json`). Markers that crowd
  together merge into a numbered cluster ([Leaflet.markercluster](https://github.com/Leaflet/Leaflet.markercluster));
  clicking a cluster zooms in, and clicking a marker opens the country like clicking its shape.
- **Optional layers.** The map key's "Layers" group switches on extra point layers. Each layer is listed in
  `src/data/map-layers.ts`, loads its data the first time it is shown, and clusters its own markers. The URL keeps
  which layers are on (`?layers=bases`) and which point is open (`&point=bases:kadena-air-base`), and both carry over
  when moving between countries.

## Content

Each intervention is one Markdown file in `content/interventions/`, with YAML frontmatter and a body
that cites its sources Pandoc-style (`[@source-id]`). The rules are enforced by a Zod schema
([`src/content/schema.ts`](src/content/schema.ts)) and `pnpm content:check`, which also runs as part of
the test suite: an entry fails if a paragraph has no citation, a citation points nowhere, it has fewer
than two sources or no primary source, or it embeds images or long quotations.

- [CONTRIBUTING.md](CONTRIBUTING.md): how to add an entry, with a field reference.
- [docs/citation-style.md](docs/citation-style.md): how sources are recorded and cited.
- [docs/entry-template.md](docs/entry-template.md): a starting point for a new entry.

Quiz questions in `content/quiz/` follow the same sourcing rules: the explanation shown after a reader
answers must cite every paragraph. See "Adding a quiz question" in [CONTRIBUTING.md](CONTRIBUTING.md).

U.S. military bases abroad are in `content/bases/`, one file per base, starting with the Congressional Research
Service's 2024 list. [docs/bases.md](docs/bases.md) explains the sources, how locations are chosen and how to add a
base.

## Deploying (DigitalOcean App Platform)

The site deploys as a free **static site**. The spec is in [`.do/app.yaml`](.do/app.yaml):

- Build command `pnpm run build`, output directory `dist`.
- `catchall_document: index.html`, so deep links like `/country/IR` work.
- `VITE_PRIMEUI_LICENSE` as an encrypted build-time environment variable.

App Platform deploys `main` itself on every push (`deploy_on_push`). Nothing applies the spec
automatically, so it records the settings made in the App Platform UI; keep the two in step, or
recreate the app with `doctl apps create --spec .do/app.yaml`.

[`ci.yml`](.github/workflows/ci.yml) runs on every pull request and every push to `main`: type
check, unit tests, the content and citation check, the build, and browser tests (axe and smoke).
CI does not gate deploys, so merge only pull requests whose checks pass.

One-time setup: connect your GitHub account to DigitalOcean so App Platform can read the repo, create
the static site from this repo's `main` branch with autodeploy on, and set the build command, output
directory, catch-all document and `VITE_PRIMEUI_LICENSE` (build time, encrypted) as in the spec.

## Licensing and third-party material

The code is [MIT](LICENSE). The written content in `content/` is
[CC BY-SA 4.0](content/LICENSE). [LICENSING.md](LICENSING.md) explains the split and the rules for
third-party material: nothing owned by someone else goes into this repository unless its license
allows it, every such item is recorded in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md), and
outside material (articles, videos, archives) is linked or embedded rather than copied.

PrimeVue 5 is commercially licensed (with a free Community License). The key is read from
`VITE_PRIMEUI_LICENSE` at build time and must never be committed. Because the app runs in the
browser, the key ends up in the deployed JavaScript; that is how PrimeVue's offline license check
works.
