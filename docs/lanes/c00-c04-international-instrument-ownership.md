# C00 / C04: Primary Products ownership of reviewed international instrument evidence

The [Trade semantic-owner registry](../audits/trade-semantic-owner-registry.json) governs Trade. The [ordinary-equipment identity audit](../audits/ordinary-equipment-identity-owners.json) governs the AccessGUDID label subset. This [separate inventory](../audits/international-instrument-primary-owners.json) checks the existing Italy, Canada and Taiwan Products readers. It does not add or republish any source rows.

| Reader | Exact native grain and coverage | Interpretation |
| --- | --- | --- |
| [Italy Ministry of Health](d-j-it-rdm-instruments.md) | **10** register type × RDM IDs | Supporting Products table export, not canonical Evidence export. Preserve distinct same-label IDs; type-1 manufacturer and initial-notification-completed date are as filed, not authorization. |
| [Health Canada MDALL](d-j-i-canada-mdall-equipment-reader.md) | **12** licence × device pairs (4 + 8), **9** parent licences, **11** device IDs | Source companions to the **same 12** published claims, not additive to the canonical Products table or Evidence export. The company ID is filed on the parent licence; device addition/removal dates are separate from parent dates. |
| [Taiwan FDA](d-j-tfda-instruments.md) | **6** complete printed licence IDs, **12** source row locators | Supporting Products table export, not canonical Evidence export. Preserve both printed prefix forms; two source locators do not make two licences. The filed issue date is not the archive date or proof of current status. |

The validator checks the actual Products entry/component/selector imports, direct runtime consumers of the exact projections, and absence of any runtime import of the four source-only receipts. Its static graph may also reach a projection through existing dashboard/Atlas context or the analytics index. That does not make those routes additional evidence owners. Reader and analytics row sets are reconciled at each original jurisdictional grain, including the existing table exporter’s exact routes and absence of free-text search, and tested separately against the canonical Evidence exporter; the Canada ordered proof-slice digest binds only its existing identity/receipt fields in the canonical release, so an unrelated release row cannot create spurious audit drift.

```sh
node scripts/validate-international-instrument-ownership.mjs
node --test tests/international-instrument-ownership.test.mjs
```

The validator operates on files already reviewed and tracked in the checkout. It is not a fresh fetch, external authorization/coverage check, or proof of cross-country equivalence or affiliation. There is intentionally no sum across these three unlike source grains and no new dataset in the runtime, export, source, or release.
