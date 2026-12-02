# Exact U.S. AccessGUDID equipment identity register and coverage screen

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7345164100). D/I same frozen comparator as the [FDA weekly listing cohort](d-ordinary-equipment-cohort.md), but entirely different FDA source grain. An exact DI/public-record-key pair is not a weekly listing, SKU, manufacturer mapping or cross-market match.

## Whole frozen comparator and current-original outcome

The [ImportDemo inventory](https://github.com/jhennessy-pharm3r/ImportDemo/blob/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf/data/stago/udi/catalogue.json) is pinned by commit and SHA-256. Its 162 pairs reconcile as:

| Disposition now | Exact pair records |
| --- | ---: |
| Previously verified: 11 canonical, 6 supporting | 17 |
| Newly verified ordinary equipment | 1 |
| Unresolved ordinary-equipment scope | 1 |
| Outside scope / excluded: 3 earlier, 18 newly confirmed as kits | 21 |
| Not assessed for publication | 122 |
| Total discovery list (not a company portfolio or product count) | 162 |

Review began from all 140 otherwise unassessed prior candidates. The FDA public weekly [classification ZIP](https://www.fda.gov/medical-devices/classify-your-medical-device/download-product-code-classification-files) provided 7,106 unique codes. We targeted the instrument classification and two ambiguous class groups, plus literal analyzer cues and uncoded rows; these together produced 18 candidates. We added two existing scope holds, for 20 exact pairs. An analyzer cue alone may describe context, not equipment. Unassessed does not mean ineligible or absent.

On 2026-12-02, all 40 exact NLM v3 lookups returned HTTP 200 and each pair's DI and record-key selectors returned byte-identical originals with exactly one matching Primary identifier. Zero unavailable or conflicting in this selected replay. These are two exact selectors over one regulator dataset, not two independent authority decisions. The 18 kit exclusions, including former hold ordinal 16, have no published identifiers, titles, device details, materials, terms or record links in this increment. Ordinal 35 remains held: a broad class and missing descriptor do not resolve the exact ordinary variant. No held identity fields are visible in the app.

The admitted ordinary equipment row is [ST art® device label](https://accessgudid.nlm.nih.gov/devices/03607450582307), Primary DI `03607450582307`, Public Record Key `9f0d0195-cd64-41d6-b391-425a3da26565`, filed labeler `DIAGNOSTICA STAGO`, filed model `58230`, catalogue number null. Its exact NLM pair has 2,705 bytes per response with fingerprint `cee216a5da23d568982ee650718303318bf4971d98a08465c52e2a126e380b3d`. The exact source record's specific FDA class GKP agrees with the FDA [administrative classification](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPCD/classification.cfm?id=GKP) and the ordinary scope flags; the direct label does not supply a description. The filed model is not a REF or crosswalk. Device publication 2016-09-15, public version 3 dated 2018-07-06, and original capture 2026-12-02 denote different events. None proves review approval, current availability, a shipment or company ownership.

## Reproduction and user-visible behavior

```bash
lane=lanes/d-udi-equipment-screen
python3 "$lane/replay.py" --upstream "$IMPORTDEMO_READ_ONLY" \
  --originals "$RETAINED_FDA_NLM_BYTES" --check "$lane/receipt.json" \
  --check-runtime "$lane/runtime.json"
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s "$lane" -v
```

The first command expects the original `foiclass.zip` and `ordinal-NNN-di.json` / `ordinal-NNN-record_key.json` (20 pairs) in the supplied capture directory. Original bodies are not attached or committed. As a fallback, replacing `--originals …` with explicit `--current` fetches public originals in memory and fails closed on any source drift. A refresh must record new vetted bytes and dispositions; no silent update is permitted. The frozen receipt separates access, match, scope hold and admission.

The existing Products AccessGUDID section now consolidates all 18 checked identities without adding a standalone finding or changing any exports, canonical counts, data JSON, route, deployment or upstream. In the U.S. evidence view, the exact DI/key search, literal filed metadata and filed-labeler filter work offline. Broad views are compact with individually accessible disclosures. A short result set opens the relevant label detail; existing canonical items link to the exact existing detail. We show each available original proof distinctly (11 canonical DI-source pins; 7 matched dual-selector source receipts), without implying every original or protected term is redistributed. See [NLM terms](https://accessgudid.nlm.nih.gov/terms). Selected administrative facts only. No catalogue equivalence, personal/contact fields, restricted terms or original archives are bundled.
