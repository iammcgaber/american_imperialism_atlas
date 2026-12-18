# U.S. military bases layer

The map's "U.S. military bases" layer shows bases abroad, one Markdown file per base in `content/bases/<id>.md`. It
is off by default. A reader turns it on in the map key, and the URL keeps it on (`?layers=bases`). A selected base is
in the URL too (`?layers=bases&point=bases:kadena-air-base`), so a link opens that base.

## Where the list comes from

The first version holds the 128 bases in 49 countries and territories that the Congressional Research Service listed
in July 2024 (Luke A. Nicastro and Andrew Tilghman, [*U.S. Overseas Basing: Background and Issues for
Congress*](https://www.congress.gov/crs-product/R48123), CRS Report R48123, appendix B, table B-1). Each base file
cites its row of that table (`pages: 'App. B, table B-1, no. 125'`). CRS reports are works of the U.S. government and
are in the public domain. The report's appendix A summarizes basing arrangements in 51 host nations, which is not
the same set of places as table B-1, so the two counts differ.

CRS sorts bases into two groups, which the map draws differently:

- **Long-standing base** (`category: persistent`): used by the U.S. military for at least 15 years, with some degree
  of U.S. operational control. Drawn as a filled square.
- **Newer or shared site** (`category: other`): newer, or run by the host country, with a lasting U.S. presence or
  access, such as the Philippine EDCA sites and Cooperative Security Locations. Drawn as an outlined square.

What the list leaves out, and why the count is lower than others:

- **Definitions.** CRS counts a base once. The Pentagon's Base Structure Report counts real-property *sites* (it has
  eight for Aviano Air Base alone), and David Vine's list counts each such site, which is how it reaches about 750
  sites in 2021. The layer's key and each country's base list say so, with links to both.
- **U.S. territories.** CRS covers bases abroad, so Guam, Puerto Rico, the Northern Mariana Islands and other
  territories are not in this list yet.
- **Unclassified sources only.** Bases the government doesn't acknowledge can't appear.

David Vine's "Lists of U.S. Military Bases Abroad, 1776–2021"
([doi:10.17606/7em4-hb13](https://doi.org/10.17606/7em4-hb13)) is cited and linked but not copied into the repo. Its
repository marks it "In Copyright". The workbook lets anyone use and cite the data with credit, but it grants no license
to redistribute or adapt it, which this repo's CC BY-SA content needs. Don't add its rows without written permission
from the author.

## Historical bases

Bases the U.S. military has left use `category: historical`. They are drawn as amber diamonds, so they differ from
active bases in shape as well as color, and the map key, marker labels, country panel and base details all say
"historical". A historical base needs a sourced `closed` date, and a base with a `closed` date must be historical
(`pnpm content:check` enforces both). The CRS list has only active bases, so each historical base cites its own sources,
preferably primary ones such as *Foreign Relations of the United States*, and has a short cited body.

The first historical bases are the five Cold War U.S. sites in Morocco (Ben Guerir, Sidi Slimane, Boulhaut, Nouasseur
and Port Lyautey/Kenitra), set up under a 1950 agreement with France and given up between 1960 and 1978.

Four former U.S. sites in Greenland follow: Narsarsuaq (Bluie West One, 1941–1958), Sondrestrom (Bluie West Eight,
1941–1992), the Grønnedal naval station and the Army garrison at the Ivittuut cryolite mine (Bluie West Seven, handed
to Denmark in 1951), and Camp Century in the ice sheet (1959–1967). Pituffik, the one active U.S. base there, comes
from the CRS list. The 2026 U.S.-Denmark-Greenland agreement allows new U.S. defense areas at Narsarsuaq and
Mestersvig; add them as active bases only once a source shows they have been set up.

## Locations

Coordinates come from [Wikidata](https://www.wikidata.org/) (CC0), and each base records the item they come from.

```yaml
location:
  lat: 26.3517
  lon: 127.7694
  precision: site        # site: the base itself; approximate: a nearby town, port or airport
  wikidata: Q608289
location_note: '...'     # required unless precision is site; say what the marker shows
```

- Use `precision: site` only when the Wikidata item is the base, or the airport or garrison headquarters it shares.
  Say which in `location_note` when it is a shared airport or a headquarters.
- Use `precision: approximate` when CRS names only a town or region, or Wikidata has no item for the base. Put the
  marker on the nearest named place and say what it is in `location_note`.
- Leave `location` out when no source gives the location, and explain why in `location_note`. The base then appears
  in its country's list as "Location not mapped" but not on the map. One base is like this now: Command Post Tango in
  South Korea.
- Follow the country CRS gives when two places share a name. King Faisal Air Base is listed under Saudi Arabia, so it
  is placed at Tabuk, home of the Royal Saudi Air Force base of that name, and not at the Jordanian base at al-Jafr.

## Adding or changing a base

```yaml
---
id: soto-cano-air-base            # same as the file name
name: 'Soto Cano Air Base'
other_names: ['Palmerola Air Base']   # optional
country: HN                       # host country or territory, ISO 3166-1 alpha-2
category: persistent              # persistent | other | historical
location: { ... }                 # see above
related: [honduras-1988-troop-deployment]   # optional: ids of entries in content/interventions
opened: 1983                      # optional, only with a source
closed: 2021                      # optional, only with a source
sources: [...]                    # same format as an entry; at least one
status: draft
last_reviewed: 2026-12-08
---
```

- A base needs one source, not the two that an entry needs, because the file records a listing rather than an
  argument. The CRS row is enough.
- A body is optional. If you write one, it follows the entry rules: every paragraph cites a source, no images or long
  quotes. A source may support only the frontmatter and go uncited in the body.
- `opened` and `closed` are there for historical bases and the time slider. Fill them only from a source. `closed`
  is required for, and only allowed on, a historical base.
- `pnpm content:check` validates every base, including that `related` ids exist.
