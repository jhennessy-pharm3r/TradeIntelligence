# D catalogue edition expansion

Draft branch `dot/catalogue-expansion` stacks on [product passports #15 at bc5155f](https://github.com/jhennessy-pharm3r/TradeIntelligence/tree/bc5155ff421dd86112ad68e4272ff73b2d64be56). The builder takes only original-byte-verified commercial catalogue observations from [D/E #3 at d9c5c0a](https://github.com/jhennessy-pharm3r/TradeIntelligence/tree/d9c5c0a7f253b86583f000b513bd9edea1b79fe9/lanes/d-e). The pinned D/E artifact SHA-256 is `7b8f2d534e39a65d0c44cb79cc5bd5e6a1770fc2acb816b1d55b016ccb5d84bb`. See the same commit’s `docs/lanes/d-e.md` for original download/access rights and receipt details. No new original-source fetch or whole-group catalogue reconstruction is claimed here.

| Printed-source edition | Language | Publication region label | REF-edition observations |
| --- | --- | --- | ---: |
| 2025 Stago U.S. catalogue | English | North America | 3 |
| 2022 English-language catalogue hosted by Stago France | English | No region specified | 5 |
| 2024 Stago Brazil catalogue | Portuguese | Brazil | 5 |

The five distinct references are **00760, 00797, 00801, 58832, 58833**. The 13 rows come from 28 eligible PDF occurrences, with 15 repeated occurrences represented as page locators rather than duplicate findings. Original lane #3 recorded 0 rejected selected occurrences; this is not a count of all entries in the PDFs. Publication editions are year precision, not inferred activity dates. Language or host location does not supply a regulatory jurisdiction, country of sale, availability, registration, UDI, formulation, implied approval or shipment. No new partner, warehouse, site, ingredient or trade claims are admitted. The FDA premarket decision remains a separate source grain.

The generator verifies exact REF strings, edition region assertions, workstream artifact hash, original source access status, PDF page(s), and source-to-claim identifiers. The release contract rejects country/date leakage, mismatched REF, invalid locator, editions attached to a partner, or unsupported catalogue scope. Catalogue records are searchable by metadata but do not appear under a selected country. The executive ledger counts evidence rows, not unique products; for REF 00801 it now shows five findings from four sources, with 0 matching refusal lines and the same two Vietnam role records from one declaration. Existing 00801 and 58832 deep links are preserved.

## Candidate checks

Release `integrated-2026-12-01-f7fdd7412a15`, SHA-256 `1ea7354d06bdbb87c33614999bf6e8c517cf310adbc2829203322bcf9b4ada1b`: 22 findings / 11 sources (6 original-byte hashes). Fourteen unit checks (eight F and six app), thirteen desktop/mobile Chromium checks, generated public release validation and the production build passed locally. Rebuild uses the existing `npm run ingest:integrated` exact pins. No client release, merge or Pages change. Next: independent scope review, exact Actions results, and wider source-verified catalogue coverage under separate review.
