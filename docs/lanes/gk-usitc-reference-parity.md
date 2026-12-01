# G/K parity: FDA trade gates and USITC statistical references

**Status:** reference dataset and source replay complete on `dot/gk-usitc-reference-parity`; independent review and application integration are pending. No deployment. No change to ImportDemo.

## Pinned comparator and migration order

The upstream comparator is [ImportDemo at `d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf`](https://github.com/jhennessy-pharm3r/ImportDemo/tree/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf). The current TradeIntelligence baseline is `0220b19a24cdef3018781acb0894bf6236c5a385`.

1. **Carry forward actual refusal lines and coverage before new trade records.** The Trade page already includes two first-party refusal lines, four replayed archives and 240 scoped France/Ireland country-months. `data/stago/refusals/public_evidence.json` and `data/regulated/refusal_charge_reference.json` separate an original FDA final action from a later FDA charge dictionary: 4/4 queried charge IDs have a current mapping, but historical dictionary language at the refusal date is not established. No national denominator or rate.
2. **Keep shipment-derived counts gated.** `data/stago/historical/coverage.json` and `data/regulated/stago_import_audit.json` record 67/130 upstream monthly receipts (66 full ZIP hashes, 63 missing, 248,068,055 all-industry source rows). `data/regulated/stago_import_lines.json` then separates 7,679 exact manufacturer-FEI-selected source lines from 1,164 review candidates. Those are upstream observations, not independently admitted to this app. Direct probes of the official Shipment Details inventory and January 2016 sample member range both returned HTTP 403 on this recheck. Maintain null for missing periods; verify original member/full archive and date-scoped legal/FEI identity before admitting any selected FDA entry/document/product line. Do not count an FDA line as a physical shipment or declared manufacturer as importer of record.
3. **Bridge listing evidence only as context.** `data/regulated/stago_fda_code_crosswalk.json` reports 5,261 exact FEI+FDA product-code overlaps to current listing context, 2,418 lines without such overlap, 40,852 candidate listing joins, and zero confirmed commercial product–import links. FDA product code, marketed catalogue REF, establishment registration and customs classification are separate identifiers. No direct SKU/material/country-of-origin join.
4. **Migrate the USITC reference as a separate tab/section, never by joining it to Stago products or the FDA code.** `hts_reference.json` supplies 125 source-scope rows in three headings (94 ten-digit statistical codes); `hts_normalized_history.json` supplies 470 source observations across five editions. An in-app reference reader can show code/suffix, dated edition, original rate-column text, separate marked endnotes and citations. It should remain outside Stago metrics and the company/SKU trade filters.
5. **Separate pharmaceutical Section 232 rules.** `data/tariff_reference.json` and `data/tariff_catalog.json` have a 149-code pharma Annex I context, not a Stago classification or a substitute for the selected USITC diagnostic/device headings. Neither reference provides Chapter 99 applicability, special treatment eligibility, a PGA flag, country-specific landed duty, or legal classification for a Stago product or shipment.

## New official-source evidence

Downloaded and SHA-256 verified ten first-party USITC chapter PDFs. Replayed 470 exact selected statistical rows, in headings 3822, 9018 and 9027, using the pinned geometric importer. Independently acquired **all five dated full USITC JSON editions** despite the earlier structured-download failures. They gave 125 selected reference rows each, including the same 94 statistical codes. The current unversioned official full export is also byte-identical to the dated 2026 Revision 23 full JSON. No original PDFs or full exports are redistributed.

| USITC edition | Full JSON source rows | PDF statistical rows | Duty-column comparisons | Raw differences | Explained printed endnotes | Unresolved |
|---|---:|---:|---:|---:|---:|---:|
| 2025 Revision 32 | 36,148 | 94 | 282 | 71 | 71 | 0 |
| 2026 Revision 3 | 35,722 | 94 | 282 | 71 | 71 | 0 |
| 2026 Revision 4 | 35,733 | 94 | 282 | 71 | 71 | 0 |
| 2026 Revision 20 | 35,805 | 94 | 282 | 0 | 0 | 0 |
| 2026 Revision 23 | 35,805 | 94 | 282 | 0 | 0 | 0 |
| Total edition × code observations | — | **470** | **1,410** | **213** | **213** | **0** |

The 213 differences are General-column printed note markers. The builder checks each exact PDF endnote text against the original structured source row's General-column endnote, and keeps both source texts. In schema 0.2 the PDF statistical child has its own code, page and row coordinate and carries no duty fields. The separate PDF 8-digit parent rate row records the actual printed rendering at its own page and cell locator. Structured JSON child and available parent rows each retain their own actual code, 0-based row index and raw own cells. Their presentation field normalizes an empty cell to null without copying parent values into the child. The per-column comparison explicitly records `child`, `parent`, or `blank`, with the actual contributing source code and index. Both original PDF-extracted and structured endnote texts are retained separately; their equivalence comparison ignores whitespace only. Publication labels/intervals are provenance, not rulings on entry-level legal effect.

- `lanes/k/usitc-reference.json.gz` is a compact, rights-aware projection using published source values, bounded label excerpts and locators. JSON SHA-256: `e348e007ac2c1688026298244a84aa68a637918b6238e878b361c264f28a1757`; gzip SHA-256: `1193fc082e3c95c9234836da1227a9b869bda4113009d7cef70f1af3338e8f1c`.
- Each `edition.rows` record separates `pdf_statistical_row`, `pdf_parent_rate_row`, `structured_child_row`, `structured_parent_row`, and `structured_comparison_columns`; printed endnotes retain the exact structured and PDF texts with source locators where applicable. The five structured JSON URL and source digests are attached to their editions; all ten chapter byte digests are in `documents`.
- Use the [USITC official historical archive](https://www.usitc.gov/harmonized_tariff_information/hts/archive/list) for original dated editions. Display excerpts and structured values, not the entire source files; verify redistribution rights separately if proposing to bundle originals.
- Classification, origin eligibility, amount due and physical shipment fields are null by contract. This source-reference artefact is not a Stago determination and is not yet displayed in the app.

## Reproduce

```sh
git clone https://github.com/jhennessy-pharm3r/ImportDemo.git /tmp/importdemo-usitc-reference
git -C /tmp/importdemo-usitc-reference checkout d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf
# Python with PyMuPDF 1.26.6; no USITC sign-in.
python lanes/k/build_reference.py --upstream-git /tmp/importdemo-usitc-reference --verify-originals > /tmp/usitc-reference.json
sha256sum /tmp/usitc-reference.json
node --test tests/usitc-reference.test.mjs
```

Five artifact tests passed, including the 2025 Revision 32 `3822.19.00.30` test that independently checks the printed 8-digit parent's Free / 25% cells and the statistical child's blank own Special cell. They ran against the exact gzip payload. The direct replay verifies raw source hashes and all record locators, refuses input drift or unresolved source differences, and does not substitute a newer revision by silently fetching “latest.” Validation runs used Python 3.12 with PyMuPDF 1.26.6. Next: independently review, then wire this bounded reference into the trade/evidence reader with explicit separation from the company trade dataset and no reliance on outbound links to interpret the columns.
