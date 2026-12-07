# Citation style

Every statement of fact in the atlas points to a source a reader can check. This page describes how sources are recorded
and cited. `pnpm content:check` enforces the rules marked **(checked)**.

## Where sources live

Each entry lists its sources in the `sources` field of its frontmatter. The body cites them by `id`. Sources are kept
per entry rather than in a shared bibliography so that an entry can be read, reviewed and moved as one file.

## Citing in the body

Citations use the [Pandoc citation syntax](https://pandoc.org/MANUAL.html#citation-syntax), which the app renders as
footnote-style references and which Pandoc, Quarto and Zotero tools understand:

| Write                       | Meaning                                   |
| --------------------------- | ----------------------------------------- |
| `[@church-1975-chile]`      | the whole source                          |
| `[@kornbluh-2013, p. 79]`   | a page (`pp. 79–84`, `ch. 3`, `doc. 12`)  |
| `[@frus-1952-54-iran; @abrahamian-2013]` | two sources for one claim    |
| `[see @kornbluh-2013, ch. 2]` | a short prefix before the key |

- Put the citation at the end of the sentence or paragraph it supports, before nothing else on the line.
- **(checked)** Every paragraph and list item must contain at least one citation.
- **(checked)** Only the forms in the table are supported. Anything else in square brackets that contains `@`, such as
  `[@a and @b]`, is rejected, so a citation can't pass the check and then fail to show its source in the app.
- **(checked)** Every cited `id` must exist in `sources`, and every source must be cited at least once.
- Cite the most specific locator you can. For document collections such as *Foreign Relations of the United States*,
  give the document number (`doc. 12`) when the claim rests on one document.
- Prefer two independent sources for any contested or surprising claim, ideally one primary and one secondary.

## Recording a source

```yaml
sources:
  - id: church-1975-chile            # citation key, lowercase kebab-case
    type: report                     # see the list below
    kind: primary                    # primary or secondary
    title: 'Covert Action in Chile, 1963–1973'
    authors: ['Kornbluh, Peter']     # people as 'Last, First'; omit for institutions
    editors: ['Howard, Adam']        # optional
    container: National Security Archive Electronic Briefing Book No. 8   # journal, series or site
    publisher: U.S. Government Printing Office
    date: 1975-12-18                 # YYYY, YYYY-MM or YYYY-MM-DD
    url: https://www.intelligence.senate.gov/sites/default/files/94chile.pdf
    accessed: 2026-12-06             # required with url: the day you checked the link
    archived_url: https://web.archive.org/web/...  # optional snapshot in case the link dies
    pages: '1–60'                    # optional; also edition, volume, issue, isbn, doi, note
```

**Keys.** Use `author-year` for books and articles (`abrahamian-2013`), and a short series name plus identifier for
documents and collections (`frus-1952-54-iran`, `nsa-ebb-435`, `church-1975-chile`). Quote titles that contain a colon.
Quote names in lists because they contain a comma.

**Types (checked).** `archival-collection`, `book`, `book-chapter`, `government-document`, `journal-article`,
`news-article`, `report`, `video`, `web-page`.

**Primary or secondary (checked).** Primary sources were produced by the people and institutions involved, at the time
or as official records: government documents, declassified files, treaties, testimony, contemporary reporting.
Secondary sources are later scholarship and journalism. Every entry needs at least one primary source and at least two
sources in total.

**Findability (checked).** A source needs a `url`, `isbn`, `doi` or `publisher`. A `url` needs an `accessed` date.
Prefer stable URLs from the publisher, a government site or a university archive. When you can, save a snapshot to the
[Internet Archive](https://web.archive.org/save) and record it in `archived_url`.

**What counts as a source.** Peer-reviewed scholarship, university presses, government records, established archives
(for example the National Security Archive) and reputable journalism. Wikipedia, blogs and social media are not sources,
though they can lead you to sources. Opinion and advocacy pieces can be cited only for what their authors argued.

## Videos and further reading

`videos` and `resources` are for readers who want to go further. They do not support claims; anything stated in the body
must cite `sources`. A documentary can be both: list it in `sources` with `type: video` to cite it, and in `videos` to
show it.

## Review status

`status: draft` means no human has yet checked the entry against its sources. A reviewer who has checked every claim
against the cited pages sets `status: reviewed` and updates `last_reviewed`.
