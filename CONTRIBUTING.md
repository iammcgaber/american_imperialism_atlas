# Contributing

Thank you for helping document the history of U.S. interventions abroad. The atlas is only as useful as it is
trustworthy, so every contribution follows three rules:

1. **Every claim is sourced.** Each paragraph cites at least one source a reader can check.
2. **Everything is in your own words.** No copied text, images or media (short cited quotations excepted).
3. **Sources are recorded the same way everywhere**, as described in [docs/citation-style.md](docs/citation-style.md).

## Adding or editing an entry

1. Pick an event. One file covers one intervention, which may involve several countries. Check
   `content/interventions/` first so you extend an existing entry instead of duplicating it.
2. Copy [docs/entry-template.md](docs/entry-template.md) to `content/interventions/<id>.md`. Name it
   `<country>-<year>-<event>` in lowercase kebab-case, for example `guatemala-1954-coup`. The `id` in the file must
   match the file name, and it becomes part of the entry's URL, so don't rename published entries.
3. Gather sources before writing. Aim for at least one primary source (a government record, declassified document,
   treaty or contemporary report) and at least one work of scholarship. Record each in `sources`
   (see [docs/citation-style.md](docs/citation-style.md)).
4. Write the body as short paragraphs in a neutral, factual voice. State what the record shows and who says so; where
   historians disagree, say that and cite both sides. End each paragraph with its citations.
5. Fill in `summary` (one or two sentences, no citations), `types`, `countries` and dates.
6. Run the checks:

   ```sh
   pnpm content:check   # schema, citation and licensing rules for every entry
   pnpm test            # unit tests, including the same content rules
   ```

7. Open a pull request and complete the checklist in the template.

New entries start as `status: draft`. An entry becomes `reviewed` when someone other than its author has checked each
claim against the cited pages and updated `last_reviewed`.

## Field reference

| Field           | Required | Notes |
| --------------- | -------- | ----- |
| `id`            | yes | Same as the file name, lowercase kebab-case |
| `title`         | yes | Up to 120 characters |
| `countries`     | yes | ISO 3166-1 alpha-2 codes, uppercase, e.g. `[IR]` |
| `start`, `end`  | `start` | `YYYY`, `YYYY-MM` or `YYYY-MM-DD`; `end` may not precede `start` |
| `types`         | yes | One or more of: annexation, assassination-plot, bombing, coup, covert-operation, economic-pressure, election-interference, invasion, military-aid, occupation, sanctions, war |
| `summary`       | yes | 20 to 400 characters, plain text |
| `sources`       | yes | At least two, at least one `kind: primary` |
| `videos`        | no  | Links to videos on their hosting platform: `title`, `url`, `creator`, `platform`, optional `date`, `note` |
| `resources`     | no  | Further reading: `title`, `url`, `publisher`, optional `note` |
| `status`        | yes | `draft` or `reviewed` |
| `last_reviewed` | yes | `YYYY-MM-DD` |

The machine-readable definition is [src/content/schema.ts](src/content/schema.ts). The check rejects unknown fields,
so a typo in a field name fails loudly.

## Licensing

By contributing you agree that your writing in `content/` is licensed under CC BY-SA 4.0 and your code under MIT, and
that you have the right to grant those licenses. Read [LICENSING.md](LICENSING.md) before adding anything you did not
create yourself; most third-party material must be linked rather than committed, and anything bundled needs an entry in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
