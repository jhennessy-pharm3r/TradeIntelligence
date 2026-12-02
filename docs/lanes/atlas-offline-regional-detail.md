# Atlas: bounded offline regional context and source eligibility

Claim: [master issue #1](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7356169230). This continues the deployed #235/#236 Atlas and Evidence implementation. It does not revive or replace the old branches. French Insee statistical geocodes (#237) and their separately reviewed Organization reader (#241) do not supply map points.

## In the app

Open **Geographic workspace** from Executive, Organization or Global Trade. The default world view retains the 1:110m country shapes, labels and evidence interactions. Fit a reviewed country, then use **Zoom to see regional detail** if necessary. At zoom 4 and above, the optional 1:50m layer draws context-only subdivision lines and selected rivers and lakes, under evidence points. Uncheck **Regional basemap detail** to use only the existing outlines and labels. Changes are local hash state, not account settings. Browser Back/Forward retain the evidence layer, geography, submitted search and exact selection; the deliberate public permalink only adds the documented nondefault outline setting, omitted for ambiguous inputs. Outer query, search text, register filters and arbitrary IDs remain excluded.

**Compare layer eligibility** gives one criterion per scope, without fabricating a map/table row. With any layer selected:
- Country context only: FDA filed address countries (plus unresolved FEIs in the table); separate official product register geography; FDA refusal reporting jurisdiction; national FT900 series; reported Saudi SFDA role jurisdiction. None of these supplies a site, endpoint, sales or product activation.
- One mapped business address, the already reviewed Lemgo point tied to FDA FEI 3003943960 plus a separate original GeoBasis NRW record. Point → select: marker and exact row highlight. **Go to selected evidence row** explicitly moves keyboard focus there; **Read atlas evidence** opens the exact finding. Back restores the correct previous record link and selected point. No measured positional accuracy, occupancy, current or operating status is assumed.
- Unassessed: operating, manufacturing, R&D, logistics, external partners, observed company imports, observed company exports, upstream route evidence, and facility exposure. Display the precise admission criterion and no rows, evidence highlights, flow lines or hazard geometries. Unknown is not a verified zero. An out-of-filter/no-match state remains distinct from unassessed. There is no new partner, site or trade policy admission.

The underlying country/activity filter and evidence-jurisdiction filter remain distinct. Current canonical release and exports do not contain these context features. The UI changes only the Atlas module; no data release, route shell, separate Organization readers, dependencies, workflow, pricing or settings modifications.

## Source receipt and replay

Source: [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/), public-domain data; [admin-1 generalization](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-1-states-provinces/), [50m physical layers](https://www.naturalearthdata.com/downloads/50m-physical-vectors/). Original editions are taken from the ZIP members; download catalogue entries for similar names are not a substitute. Capture 2026-12-02 UTC, two ordinary downloads per consumed archive, byte-identical:

| Original ZIP | Edition | Archive bytes | SHA-256 | Source features → context |
|---|---|---:|---|---:|
| [Admin-1 lines](https://naturalearth.s3.amazonaws.com/50m_cultural/ne_50m_admin_1_states_provinces_lines.zip) | 5.1.0 | 261730 | `464e762020d198257a07f5f62eb7cbfc287fccbc0a6db788d8068b49844d951e` | 581 → 581 |
| [River/lake centreline](https://naturalearth.s3.amazonaws.com/50m_physical/ne_50m_rivers_lake_centerlines.zip) | 5.0.0 | 504454 | `c607d9d7e7702827a7996fff6dc17b87a338c5ed3b52d12c402e0c9669cc7b56` | 478 → 125 |
| [Lakes](https://naturalearth.s3.amazonaws.com/50m_physical/ne_50m_lakes.zip) | 5.0.0 | 252615 | `f28d42c286d96b57a17aac2cbeb432f8c65532c20063495711fbc64e24666df3` | 412 → 227 |

Subdivision lines are only publisher context for Australia, Brazil, Canada, China, India, Indonesia, Russia, South Africa and the U.S. No projected subdivision lines for France/Germany; the selected Rhine, Seine and other rivers improve orientation there. River selection: publisher scale rank ≤3 and exact selected publisher English labels Rhine, Seine, Loire, Rhône, Elbe, Weser when present. Lakes: simplified exterior extent reaches 0.55° on either axis. Not full physical geography or jurisdiction boundaries; generalized de facto outlines do not settle legal borders. No street, parcel, building, private, local water classification or operational layer. Original projected reference precision is reduced (Douglas–Peucker at 0.04°, then three decimal places); these operations do not apply to the published Lemgo evidence point.

Replay with Python 3.12 and GDAL 3.10.3, recreating the Node-imported runtime asset from an off-repo directory with the exact named ZIPs:

```bash
python -B lanes/atlas-regional-context/replay.py --originals /path/to/zip-directory --output /tmp/regional.json
cmp /tmp/regional.json src/atlas/natural-earth-regional.runtime.json
python -B -m unittest discover -s lanes/atlas-regional-context -v
```

The 281,072-byte projection SHA-256 is `1c757d1324b2d8a5be607d3cdbea44643aa00e76aac6fbf5841537f10c7c3586`; replay cap 320,000 bytes. Neither original binaries nor full raw shapefile attributes are distributed. Only in-viewport shapes after bbox intersection are drawn; visible-layer maximum is 96 regional + 48 river + 32 lake features, with no point or filter key passed to context geometry. The world still loads and works without remote tiles. Leaflet 1.9.4 and BSD-2-Clause notice remain. OpenStreetMap contributor data and the OSMF public tile service are separate: [ODbL/attribution](https://www.openstreetmap.org/copyright), [OSMF tile terms](https://operations.osmfoundation.org/policies/tiles/). No OSM in this milestone; offline use of the public tiles is not permitted and a licensed, bounded self-hosted street extract was not needed for these evidence journeys.

## Verification boundary

Validate canonical release and verify the four existing static app asset classes (index, single JS, single CSS, canonical JSON); atlas context is bundled in JS, not a raw download path. Exact-base Vite JS measured 1,340,319 bytes (432,453 bytes under deterministic gzip); candidate JS 1,630,026 bytes (536,098 gzip), +289,707/+103,645 bytes respectively. That is the cost of preserving a one-module, offline first-load package and the four static asset classes. Candidate JavaScript, stylesheet, index and release JSON are individually manifest-verified. Target actual production entry in Chromium and Firefox with 320px and 1440px viewports. Existing atlas basemap, country filter, Saudi source, privacy, and exact address histories plus new zoom, table and layer tests are exercised after initial online document load and with browser network then offline. This is not an independently approved release, a physical-device/assistive-tech test, an executive acceptance receipt or actual deployment.

Next: independently review narrowed exact source replay/UI and any eligible future operating-site, endpoint or exposure gates. Integrate as a coherent release only after the exact reviewed production package and private-platform approval; do not repin from this branch.
