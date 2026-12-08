# Third-party notices

This file records every piece of third-party material that is **checked into this repository**
or **shipped in the built site**, with its source and license. Add an entry whenever you add
such material. Material we only link to or embed from its owner (articles, videos, archives)
is not copied here and is tracked with the content's sources instead. The rules for what may be
added are in [LICENSING.md](LICENSING.md).

## Data checked into the repository

### Natural Earth: Admin 0 Countries, 1:110m

- **Files:** `public/geo/countries-110m.json`
- **Source:** Natural Earth v5.1.2,
  [`ne_110m_admin_0_countries.geojson`](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_admin_0_countries.geojson)
- **License:** Public domain. See [Natural Earth terms of use](https://www.naturalearthdata.com/about/terms-of-use/).
  Attribution is not required; the map credits "Natural Earth" anyway.
- **Changes:** Reduced to the `iso2`, `iso3` and `name` properties and coordinates rounded to three
  decimals by `scripts/build-geo.mjs`. Boundaries are shown for reference only and imply no position
  on disputed territory.

### Natural Earth: Admin 0 Countries, 1:50m (small-country points)

- **Files:** `public/geo/small-countries.json`
- **Source:** Natural Earth v5.1.2,
  [`ne_50m_admin_0_countries.geojson`](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_admin_0_countries.geojson)
- **License:** Public domain, as above.
- **Changes:** `scripts/build-geo.mjs` keeps only the countries that the 1:110m shapes leave out or that are
  smaller than 15,000 km² there, and for each keeps the ISO codes, the name and Natural Earth's label point
  (`LABEL_X`/`LABEL_Y`, rounded to three decimals). No boundaries from this file are included.

### Congressional Research Service: list of U.S. overseas bases

- **Files:** `content/bases/*.md` (the base names, host countries, categories and table row numbers)
- **Source:** Luke A. Nicastro and Andrew Tilghman, [*U.S. Overseas Basing: Background and Issues for
  Congress*](https://www.congress.gov/crs-product/R48123), CRS Report R48123, July 10, 2024, appendix B, table B-1.
- **License:** Public domain. CRS reports are works of the U.S. government and are not subject to copyright in the
  United States, as the report itself states.
- **Changes:** One file per row. Host countries converted to ISO 3166-1 alpha-2 codes. CRS's "Persistent U.S. Military
  Presence?" column became `category` (`persistent` or `other`). Names that wrap across lines in the PDF are
  written out in full, and "Camp Melchor Dela", as the table prints it, is given its full name, Camp Melchor Dela Cruz.

### Wikidata: base coordinates

- **Files:** the `location` of each file in `content/bases/`
- **Source:** [Wikidata](https://www.wikidata.org/), coordinate location (P625) of the item named in each file's
  `location.wikidata`, retrieved 2026-12-08.
- **License:** [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Attribution is not required; the map
  credits Wikidata anyway.
- **Changes:** Coordinates rounded to four decimals. Where Wikidata has no item for a base, the marker uses a nearby
  town, port or airport, and the file says so in `location_note`.

### New America: America's Counterterrorism Wars (US strikes)

- **Files:** `public/data/us-strikes.json`
- **Source:** New America, "America's Counterterrorism Wars" per-strike databases for
  [Pakistan](https://www.newamerica.org/insights/americas-counterterrorism-wars/the-drone-war-in-pakistan/),
  [Yemen](https://www.newamerica.org/insights/americas-counterterrorism-wars/the-war-in-yemen/),
  [Somalia](https://www.newamerica.org/insights/americas-counterterrorism-wars/the-war-in-somalia/) and
  [Libya](https://www.newamerica.org/insights/americas-counterterrorism-wars/the-war-in-libya/), downloaded as CSV
  from the Google Sheets those pages publish. The retrieval date is recorded in the file.
- **License:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), per New America's
  [Creative Commons policy](https://www.newamerica.org/creative-commons/). Credit: "Data: New America". The map
  attribution and each strike's detail panel credit New America and link to the country page.
- **Changes:** `scripts/build-strikes.mjs` keeps only US drone and air strikes that have a date and coordinates (it
  drops ground raids, rows New America marks for removal, and strikes by other forces in Libya), keeps the place,
  date, coordinates, strike count, president (as a full name), low/high deaths split into militants, civilians and
  unknown status, target group and the names of the outlets cited (links reduced to their site's name), rounds
  coordinates to four decimals and assigns ids derived from each record. New America's prose descriptions are not
  included.
- **Not bundled:** the Bureau of Investigative Journalism's drone strike data (and the 2018 "Drone Wars" student
  project spreadsheet built from it) is CC BY-NC-ND 3.0, so it is linked, not copied. It is the main public record
  for Afghanistan (2015 to 2020), which New America does not track.

## Libraries shipped in the built site

These are installed from npm (not vendored) and bundled into `dist/` at build time.

| Package | License | Notes |
| --- | --- | --- |
| [Vue](https://github.com/vuejs/core) | MIT | |
| [Vue Router](https://github.com/vuejs/router) | MIT | |
| [Pinia](https://github.com/vuejs/pinia) | MIT | |
| [Leaflet](https://github.com/Leaflet/Leaflet) | BSD-2-Clause | Requires its copyright notice in distributions; the map's attribution links to Leaflet and this file reproduces the notice below. |
| [Leaflet.markercluster](https://github.com/Leaflet/Leaflet.markercluster) | MIT | Groups the small-country markers into numbered clusters. The MIT license asks that its notice be kept; it is reproduced below. |
| [PrimeVue](https://primevue.org), `@primeuix/themes`, PrimeIcons | PrimeUI License (commercial, with a free Community License) | Needs a license key at build time (`VITE_PRIMEUI_LICENSE`). See https://primeui.dev/licenses. |

### Leaflet copyright notice

```
BSD 2-Clause License

Copyright (c) 2010-2023, Volodymyr Agafonkin
Copyright (c) 2010-2011, CloudMade
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are
permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of
   conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list
   of conditions and the following disclaimer in the documentation and/or other materials
   provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY
EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL
THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT
OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION)
HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR
TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

### Leaflet.markercluster copyright notice

```
Copyright (c) 2012-2026 David Leaver and contributors

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```
