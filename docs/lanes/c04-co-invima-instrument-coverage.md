# C04 — Bounded Colombian INVIMA ordinary instrument screening

**Aggregate source-only; no records admitted.** The [INVIMA medical-device registration dataset](https://www.datos.gov.co/d/y4qt-w6tk) at the publisher's **2026-11-16 12:29:49 UTC** data update (separate from capture) returns **36 manufacturer-role source rows under five distinct literal company strings**, using four fixed uppercase prefixes: DIAGNOSTICA STAGO, TCOAG, HEMOSONICS and STAGO SAS. Periods, abbreviations and a truncated literal stay distinct. The prefix results are not validated company legal aliases, distinct registrations, products, standing, or a group portfolio. No names or records are deduplicated to produce the 36; the source aggregates are retained at their actual role-row grain.

Within that fixed manufacturer-role scope, four separate **count-only** predicates returned zero matching rows: coagulometer stem, analyzer stem, a bounded `STA … MAX` expression, and instrument stem. They are not an exhaustive title, brand, registry or legal-entity search. The same endpoint reported **49** rows for a positive query on the `COAGUL…` title prefix without the manufacturer constraint. That is only a selector/endpoint positive control, not a count of products, group instruments, unique registrations, currently applicable registrations or Colombia-wide coverage. No case-level product, technical, use/procedure, materials, or company/contact rows were retrieved for this evidence receipt.

The separate [INVIMA certificate index](https://www.datos.gov.co/d/ymcw-dsmk), at the **2026-11-26 16:48:54 UTC** data update, returned zero rows in one exact-brand plus whole-instrument title filter. A non-obligation certificate is not a registration; this separate zero is not a regulatory determination that any instrument is or is not required to register. Both scopes remain bounded even when consulted together. No app negative, firm-to-model or model-to-UDI, partner/market, material, compliance, shipment or operating-site finding.

## Source, licence and replay

Publisher: **Instituto Nacional de Vigilancia de Medicamentos y Alimentos (INVIMA)**. **Fuente: Portal de Datos Abiertos www.datos.gov.co**. Both exact machine catalogue entries say `CC_40_BY_SA`; the dated transformed aggregate receipt and the same source-derived `ROLE_COUNTS` data in `replay.py` (not the surrounding replay or project code) are provided under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), with the count-only scope and publisher dates preserved. [Portal terms and required attribution](https://herramientas.datos.gov.co/terminos) apply. Author-observed anonymous calls on **2026-12-04 UTC**: each retained pass held two official catalogue and seven aggregate responses; the nine pairs are exact bytes. The [receipt](../../lanes/c04-co-invima-instrument-coverage/receipt.json) pins exact query URLs, sizes and hashes; retained bodies stay outside Git. A one-off rejected query syntax was replaced with the valid same documented selector; that error is not counted and was never treated as a zero or an access-control bypass.

Australia is a separate **reuse hold**, not a no-match: the [TGA website copyright statement](https://www.tga.gov.au/about-us/using-our-website/copyright) restricts commercial reuse absent a stated exception. No ARTG case fields, copied source text, restricted bodies or identifiers are included or pursued through another path.

```sh
lane=lanes/c04-co-invima-instrument-coverage
python -B "$lane/replay.py" "$CAPTURE_A"
python -B "$lane/replay.py" "$CAPTURE_B"
INVIMA_COVERAGE_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```

A later data vintage, different aliases, error/empty response without explicit aggregate zero, revised scope, licence change or an unavailable source requires review. No runtime, canonical, export, release or other repository changes.
