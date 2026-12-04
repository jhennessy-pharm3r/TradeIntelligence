# S0c — standalone reference and aggregate isolation

- Parent: #439 corrected head `d23162691a5e957d5da2a573b9d7efd1603750ec`; separate stacked branch `dot/s0-tariff-national-isolation-20261204`.
- Owner directive: STAGO_CLIENT_READINESS.md. No source admission, new source extraction, legal conclusion or product-specific tariff classification.
- Retire two unrestricted reference routes, three national aggregate panels, and national Atlas layer. Preserve all retained Stago records, source register and maps. Old URLs (including conflicting national layer parameters) explicitly fail closed rather than redirect to a broader selection.
- Retired tracked projections: tariff catalogue (149 entries), historical USITC (original archive), three FT900 issue files, Eurostat equipment and CIMT equipment projections (seven physical inputs). Original bytes and historical metric receipts remain pinned for research. Together with the five retired market/NDC generated files, the trade semantic registry explicitly tracks twelve retired inputs. These are distinct physical projections, not product counts.
- Keep all offline model and original provenance tests. Seven reference-only browser specs and four prior versions of mixed shell/trade/mobile specs are preserved verbatim under research-tests/retired-reference. Retained mixed tests preserve Stago receipt and evidence drill-down, keyboard, navigation, scope and offline assertions; add new explicit negative reference routes.
- No classification or applied duty asserted; retain only product-evidence requirements and an official regulatory-source workspace link. 
- Pending: exact push/PR Quality, repeat independent review, actual desktop/mobile artifact inspection, main validation, stage and hosted verification. Do not merge stacked changes before parent is integrated. S0 broader cohort disposition and S1–S7 are not complete.

## Retained overview correction

Exact run 47344056715 reached browser tests with one failure in executive-coverage: Overview still linked to the retired historical tariff reader. Removed the leftover `usitc-reference` import from the Overview and replaced the CTA with the existing official regulatory-source metadata register. Retained filter parity, evidence counts, mobile/desktop screenshots and Back behavior; verify actual USITC source metadata only and no code lookup. The prior mixed browser spec is preserved verbatim in research-tests/retired-reference. No broad schedule, classification or duty reinstated. Fresh exact CI and review required; reconcile #439 after integration.
