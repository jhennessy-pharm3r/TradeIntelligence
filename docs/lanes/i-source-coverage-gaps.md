# Evidence Library: scoped source coverage gaps

This supporting register displays one **reviewed administrative register cohort** per row, separate from published findings, published source records, and held commercial-role leads. It does not establish any company's registrations, product or market absence, current authorization, procurement or external relationships.

| Dated project receipt (2026-12-02 UTC) | Review grain and result | Why not admitted |
| --- | --- | --- |
| [Singapore HSA](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7351981522) | One register CSV, 20,860 logical data rows; 39 nested exact tokens and no exact parent name; zero admitted | Nested model names are not standalone registrations. Catalogue and printed date scopes differ. |
| [Hong Kong MDD](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7353198856) | Official search shell and terms; device-result count unassessed; zero admitted | Rights hold precedes result search. Open annual totals are not individual device listings. The unpopulated shell is not a zero-result query. |
| [South Korea MFDS](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7351593603) | Source catalogue and terms; device-record count unassessed; zero admitted | Public catalogue reuse labels do not remove the key requirement; category summaries are a different grain. No keys sought or device-data API calls made. |

Only fixed receipt-backed administrative review summaries and reusable aggregate counts appear in the browser. Optional original and tracker links are not runtime dependencies. The table's own controls narrow this fixed ledger; canonical search/issuer filters do not. Counts of source records assessed and records admitted have distinct definitions; unassessed exports as null/blank, never zero. CSV/JSON use separate supporting scope and permit only an allowlisted exact receipt-detail URL, with no analyst text or unrelated filter state. No canonical data, terms, source access or publication path is changed.

Focused replay: `node --test tests/source-coverage-gaps.test.mjs tests/analytical-table.test.mjs`; production browser `npm exec playwright test -- --workers=1 tests/source-coverage-gaps.spec.ts tests/evidence-analytical-register.spec.ts`. Verify both 320px and 1440px through the existing Evidence Library (including offline return to exact opener), plus legacy counts, no outbound and download privacy.
