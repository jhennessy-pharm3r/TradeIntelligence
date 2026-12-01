# Scoped FDA refusal-gap coverage in the app

Draft branch `dot/g-scoped-coverage-ui` on reviewed #10. Includes no new refusal observations. It projects the pinned FDA legacy public report artifact in #12 at `2c5990cea0750d5f9ceccb327bebf0a314b5c895`. The integration rechecks the artifact SHA-256, 120 consecutive months, France/Ireland bins, screened-line sums, and positive-control identities against the pinned #5 refusal records. CI fetches all pinned inputs and requires byte-identical replay.

The trade page keeps three distinct measures: archive groups successfully replayed (4 of 6), upstream Shipment Details receipts (67/130 with no independently admitted line), and the scoped FDA legacy report result (240/240 France and Ireland country-months, 4,014 original source lines screened, zero matches for the two named manufacturer FEI pairs). The last figure is not shipment activity, a company-wide result, or a refusal rate; it only describes this coverage test. The two national ZIP gaps remain unresolved. No claim of new ingestion completion or deployment.

The scoped report is coverage-only and does not participate in a commercial REF or evidence jurisdiction filter. Browser tests confirm 00801 has no trade record, but the scoped coverage box still explains the original study population. The two source-linked refusal observations remain unchanged.
