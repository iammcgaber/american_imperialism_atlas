---
# Copy this file to content/interventions/<id>.md and fill it in.
# Rules: CONTRIBUTING.md and docs/citation-style.md. Run `pnpm content:check` before opening a pull request.
id: country-year-event # must equal the file name
title: Short name of the event
countries: [XX] # ISO 3166-1 alpha-2 codes
start: 'YYYY-MM-DD' # or YYYY or YYYY-MM
end: 'YYYY-MM-DD' # optional
types: [coup] # annexation, assassination-plot, bombing, coup, covert-operation, diplomatic-support,
  # economic-pressure, election-interference, forced-removal, invasion, military-aid, occupation, raid, sanctions, torture, war
summary: >-
  One or two plain sentences for the map and list views. No citations here.
sources:
  - id: author-year
    type: book
    kind: secondary
    title: 'Title: Subtitle'
    authors: ['Last, First']
    publisher: Publisher
    date: 'YYYY'
  - id: series-identifier
    type: government-document
    kind: primary
    title: Title of the document or volume
    publisher: Issuing office
    date: 'YYYY'
    url: https://example.gov/document
    accessed: 'YYYY-MM-DD'
videos: []
resources: []
related: [] # optional: ids of other entries in content/interventions
status: draft
last_reviewed: 'YYYY-MM-DD'
---

Background in your own words, ending with a citation [@author-year].

What happened, with the most specific locator you can give [@series-identifier, doc. 12].

Consequences and how the record became public [@author-year, pp. 100–112; @series-identifier].
