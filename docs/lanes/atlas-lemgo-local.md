# Offline Atlas context: six Lemgo settlement outlines

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7357563185). The exact source and four-asset package scope were cleared for an independent **draft** only. It is separate from the current #251 demo and makes no Pages, release, settings, workflow or canonical evidence change.

## Publisher/source and date grain

[GeoBasis NRW WFS 2.0 capabilities](https://www.wfs.nrw.de/geobasis/wfs_nw_atkis-basis-dlm_aaa-modell-basiert?service=WFS&request=GetCapabilities&version=2.0.0) identify provider Geobasis NRW and explicitly name [Datenlizenz Deutschland Zero 2.0](https://www.govdata.de/dl-de/zero-2-0) in `ows:Fees`, `ows:AccessConstraints=NONE`, and source type `adv:AX_Ortslage`. The exact service metadata record is [2a6c3d93-9681-42dd-8f2e-60dc96b805e6](https://www.distributions.informationgrid.eu/trefferanzeige?docuuid=2a6c3d93-9681-42dd-8f2e-60dc96b805e6&maintain=Nordrhein-Westfalen), which advertises monthly updates and a September 2026 snapshot in its index. Do not equate that indexed date with these dynamic capture bytes or imply current settlement/occupancy. [Prior NRW technical type guide, 6.0.1 p112](https://www.bezreg-koeln.nrw.de/system/files/media/document/file/geobasis_landschaftsmodelle_aktuell_basis_dlm_objektartenkatalog_nrw_6-0-1.pdf#page=112) describes `AX_Ortslage` as contiguous built-up context, not a municipality record. GML response schema ATKIS Basis-DLM / NAS 7.1; WFS version 2.0.0; requested GML 3.2.1 / EPSG:25832; source `srsName` explicitly confirms easting,northing. Original response date 2026-12-02 on all inputs; the date label in-app is **captured**, not survey/geometry effective date.

One fixed public town-area rectangle is `488500,5762000,497500,5767000` EPSG:25832, 45 km², not a search for property/building IDs, a buffer declaring site extent or an inferred scope. Two ordinary HTTP 200 GetFeature calls used the same BBOX and a 64 feature / 600,000 byte cap; `resultType=hits` independently verifies 12 matched (0 returned on hits) while response wrappers say unknown number matched. Names allowlisted at only six of those 12, with no address, route, building, licensing, people, affiliation, hazard, water or operational resource ingested. We separately checked a candidate hydro query and stopped at its 64-feature cap without projecting any result.

| Original | Bytes | SHA-256 |
|---|---:|---|
| Capability XML | 74944 | `70713c1ade055d345668227131236e617508b4bb85f9e8d9d475cbacdf4f8ca5` |
| Ortslage first GML | 96506 | `0db505af7a8657599b60125753d6f813f90dac120e2dabe86657843475d251cf` |
| Ortslage repeat GML | 96506 | `fa85bce0926094dde6fd8053434b739946a88675b49305c49e04d229a4557399` |
| Exact count/area hits | 353 | `4f03fbed43d8628139546b86f83b93a729bd5e3d91df712d1251c8b1d52b8f00` |

The two response bytes differ only in the unique response envelope `timeStamp`; byte comparison after replacing that one timestamp yields identical SHA-256 `0bbb0fd541fc703a3aadead375f81aa192f77c763ac60690b647fe0beb49aee6`. The raw originals remain off-repo. The replay takes an explicit directory containing the four original files listed above. No direct GovData legal-text retrieval claimed here; the exact publisher license declaration is checked from retained bytes.

## OSM variation considered and not acquired

[OSMF licensing and Produced Work guidance](https://osmfoundation.org/wiki/Licence/Licence_and_Legal_FAQ), [attribution guidance](https://wiki.osmfoundation.org/wiki/Licence/Attribution_Guidelines), and [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) distinguish OSM data, derivative databases and rendered Produced Works. For a derivatives workflow, the project would need explicit on-map credit/licence, exact acquired extract rights/date and source availability, separate derivative data packaging with applicable share-alike/access, and attribution in exports/screenshots as applicable; do not infer an unrelated release licence is compatible. [Public OSMF tiles](https://operations.osmfoundation.org/policies/tiles/) do not permit offline prefetch/archiving. No bulk download, scrape, tiles, OSM transfer, paid service or alternate access. The verified primary local vector service avoids ODbL integration for this prototype without treating OSM as closed data.

## Projection/interface and separation

`lanes/atlas-lemgo-local/replay.py` authenticates exact raw lengths/SHA and capability/license plus cohort count, rejects unknown/ring/axis errors, keeps six exact labels and settlement-shaped Polygon/MultiPolygon geometry only, clips to documented town area, simplifies at 45 m in UTM, transforms to OGC:CRS84, rounds to 4 decimals and caps 15,000 bytes. GDAL 3.10.3 tested. Output `src/atlas/lemgo-settlements.runtime.json` is 5,756 bytes, SHA-256 `b5b90c7942979b88299580f1257525c8db7629623e3cbf17039f5c9fa636f8b9`. Dashed mint geometry and small neutral labels are intentionally noninteractive, exposed to assistive technology only as named readout/legend summary, not accessible evidence points or marker count. Legend explicitly scopes them to settlements, not company locations, activity, structures, surveyed boundaries or an address verification. The existing orange business-address point, one evidence row, source grades, canon and active refusal/role layers are unchanged. Colliding map labels are omitted; the place-name disclosure lists all six separately from evidence.

Only the full Atlas with the exact existing FEI 3003943960 point visibly selected within compatible geography may offer the local-context button. No user coordinates passed; shareable public permalink excludes the prototype-only mode and all searches. Local native history can restore the selected context on Back; fixed route enum cannot select arbitrary regions, and leaving the eligible evidence layer clears it. No third-party request on load/interaction; source and licence URLs are optional audit links.

The observed service parameters for both original GetFeature responses (WFS documented query, no pagination or broad sweep): `service=WFS`, `version=2.0.0`, `request=GetFeature`, `typeNames=adv:AX_Ortslage`, `bbox=488500,5762000,497500,5767000,urn:ogc:def:crs:EPSG::25832`, `srsName=urn:ogc:def:crs:EPSG::25832`, `outputFormat=application/gml+xml; version=3.2`, `count=64`. The count-only original used the same type/area/CRS with `resultType=hits` instead of count or output override. New timestamped responses do not replace these immutable audit hashes.

Local replay:

```bash
python -B lanes/atlas-lemgo-local/replay.py --originals .sources --output /tmp/lemgo.json
cmp /tmp/lemgo.json src/atlas/lemgo-settlements.runtime.json
python -B -m unittest discover -s lanes/atlas-lemgo-local -v
node --test tests/atlas-lemgo-local.test.mjs
```

Prototype retains the same four production asset classes: root index, single JS/CSS, and the unchanged canonical JSON. The settlement projection is bundled, not a new public endpoint. No raw source, map imagery, screenshots, or generated build package are tracked. This does not verify publication or physical-device/manual assistive-tech acceptance.
