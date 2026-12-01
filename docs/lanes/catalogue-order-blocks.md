# D parity: exact catalogue equipment, accessory and software order references

Compared TradeIntelligence main `d13520449d5c8163293daad8e1a00e7dda1b05c3` against ImportDemo `d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf`. The pinned latest-reference master contains 129 REF strings. The separate 564 upstream dated observations are candidates with different scope and are not a denominator for this exact cohort.

## Source and selection receipt

| Source | Original bytes and SHA-256 | Checked | Accepted edition observations | Unresolved edition pairs |
| --- | --- | ---: | ---: | ---: |
| [Stago US-hosted 2024 catalogue](https://www.stago-us.com/sites/stago_us/files/2024-04/US_Product_Catalog.pdf) | 15,445,983 · `6b2079265ebff5ceaef6741ab74faf0dfe61de5500335997db29673dbbd70126` | 57 pages | 23 | 2 |
| [Stago North America 2025 catalogue](https://www.stago-us.com/sites/stago_us/files/2025-03/2025%20DSI%20Product%20Catalog%20-%20NA_PROM_24_0112.pdf) | 14,511,099 · `6b434f5e9ada1a7a95243ae4ad00962a1ac7168a90a6a279c4d4416ff8d0478b` | 55 pages | 21 | 4 |

Re-fetched both first-party files and matched their byte hashes to the pinned upstream inventory. Checked 25 deliberately selected comparator REFs across both editions: 50 potential reference/edition pairs, 44 admitted, 0 rejected, 6 unresolved. Nineteen REFs are admitted in both editions and all 25 in at least one edition. The other 104 comparator REFs were not evaluated by this lane; some were already admitted separately. No result here is a complete inventory, a product withdrawal, or proof of absence. Unresolved: `59022` and `87152` in 2024; `86177`, `86182`, `86191`, `86295` in 2025.

The replay checks exact REF and normalized designation in an order, disposables or spare-parts table; matching page/table anchors and one record per REF per source. An adjacent label in the same visual column is allowed only for the reviewed split layout (e.g. `00741` appears on separately observed PDF pages 5, 10, and 13 in both editions). Preserved all exact pages for repeating labels rather than silently choosing one. Only short designations, identifier, pages, edition scope and source fingerprints are admitted; no full brochures, table screenshots, specifications, formulations, authorization, current availability, shipment, or exact UDI inference. The 2024 host and filename are not a source assertion of a publication region or country of sale. The 2025 North America edition label is not a regulatory jurisdiction. No admitted REF overlaps the current AccessGUDID catalogue-number subset.

## Integrate and reproduce

Read the rows in Products & materials, e.g. `#/products?q=00741`, then choose either file and view exact locators, fingerprint and related records without leaving the app. The 2025 source object and all prior claims remain unchanged; only the new 2024 source is added. The release now has 30 unique catalogue REFs across 57 selected observations in four files, not 30/129 automatically verified global or U.S. products.

Save both official originals as `2024.pdf` and `2025.pdf` in a temporary directory and run:

```sh
python -B lanes/d-catalogue-order/replay.py --upstream <ImportDemo checkout> --originals <PDF directory>
python -B -m unittest discover -s lanes/d-catalogue-order -v
npm run ingest:integrated && npm run validate && npm test && node --test lanes/f/screen.test.mjs && npm run build
npx playwright test
```

Release `integrated-2026-12-01-0d645a07546f` (96 findings, 28 sources, 16 original-byte receipts); release SHA `986cadfe7b01b6f660c8159afe16fbb3301d00a036c4e4ff18c5c0d0d534653f`, per-row source receipt `a7bf02b36d2b831e24cf6634253694ebd6a4db92d383e28cf74fc95ca8caa501`, branch build manifest `b7665452c3b688397bc7369cf258db3fb0f6be6d1558c224a0b12cd279946b75`. No Pages pins, deployment, or upstream repository changes.
