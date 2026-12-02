# K: Eurostat Comext extra-EU27 equipment context, 2021–2025

[Issue #1 scope](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7351162365) · [checked source receipt](../../lanes/k-i-eu-comext-equipment/receipt.json). Source-only market context, not among canonical findings, exports or the app.

The official no-key [Eurostat Comext API](https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-getting-started/comext-database) supplied ten distinct observations in two dissemination formats: five annual periods each for HS6 **901811 (Electro-cardiographs)** and **901812 (Ultrasonic scanning apparatus)**, both exact English source labels from the bounded product dimension. The data flow is `ESTAT:DS-045409(1.0)`, DSD `6.7`; the applicable structure and three official codelists are byte-pinned, with exact product labels verified from the bounded response rather than a full product-codelist download. The two six-digit product subheadings are kept separate and are not a medical-device total. All observation values match exactly in JSON-stat and SDMX-CSV.

| Reporting geography | Partner aggregate | Flow | Unit and valuation |
| --- | --- | --- | --- |
| `EU27_2020`, fixed EU-27 composition as published | `EXT_EU27_2020`, Extra-EU27 (from 2020) | `1`, imports | Current-price EUR as published, not millions or dollars. Eurostat statistical border value, CIF basis for imports. |

**Snapshot and uncertainty.** Eurostat's data update is **2026-11-13T11:00:00+0100**, captured on 2026-12-02 UTC. CSV's printed local time `13/11/26 11:00:00` is retained separately. This is one revised dataset snapshot for 2021–25, not an early/as-issued series, a 2026 value or a current estimate. The distinct, similar-looking official codelist code `EU27_2020_EXTRA` returned ordinary HTTP 200 with an empty partner axis and no values on this query. That is not zero, no trade, a literal `EXT_EU27_2020` match or meaningful evidence for a company. No missing cell was replaced with a zero; genuine recorded numeric zero and unavailable/null are handled distinctly by the rules. If the named positive snapshot lacks an expected cell or has flags/conflict, the complete snapshot check fails rather than filling or guessing.

[Eurostat detailed metadata](https://ec.europa.eu/eurostat/cache/metadata/en/ext_go_detail_sims.htm) covers scope, current prices, valuation and revision rules. Neither the extra-EU aggregate nor these specific HS subheadings should be combined with FT900 Medical equipment, national U.S. valuation, any member-state total or an intra-EU total. No inflation, FX or partner allocation is performed. No company, origin country, route, shipment volume or customs-duty inference. No FDA, HTS or exact product mapping. Codelist abbreviations or labels are not a basis for classifying a firm's product. No technical documents or raw bulk files were retained for publication.

**Reuse:** Eurostat, DS-045409, exact extract and time labels, attribution per [Eurostat's reuse notice](https://ec.europa.eu/eurostat/help/copyright-notice). Only published statistical facts and narrow source metadata are republished, not complete datasets, raw files or publication material.

## Replay

Use ordinary public GET on the URLs listed under `provenance`, saving each exact original by its local file name in a temporary directory. All nine used originals returned 200; download exactly those bounded URLs, not the unfiltered dataflow. The replay requires the original byte length and SHA-256 before checking source classification/version, dimension/index order, exact geography/flow/unit/periods, known-empty control, matching published cells and no partial or changing snapshot. A later official revision must be separately captured and re-reviewed.

```sh
lane=lanes/k-i-eu-comext-equipment
python -B "$lane/replay.py" "$ORIGINALS" --check "$lane/receipt.json"
EUROSTAT_COMEXT_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```

No dependency beyond Python 3.12 standard library. No app, upstream, release, workflow or Pages changes. Independent review before considering a separate source-scoped market panel.
