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

## Libraries shipped in the built site

These are installed from npm (not vendored) and bundled into `dist/` at build time.

| Package | License | Notes |
| --- | --- | --- |
| [Vue](https://github.com/vuejs/core) | MIT | |
| [Vue Router](https://github.com/vuejs/router) | MIT | |
| [Pinia](https://github.com/vuejs/pinia) | MIT | |
| [Leaflet](https://github.com/Leaflet/Leaflet) | BSD-2-Clause | Requires its copyright notice in distributions; the map's attribution links to Leaflet and this file reproduces the notice below. |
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
