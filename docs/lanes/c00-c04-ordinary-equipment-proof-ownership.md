# C00 / C04 — Existing ordinary equipment identity ownership

[Machine receipt](../audits/ordinary-equipment-identity-owners.json) · [existing Products U.S. label register](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/products?country=US) · [prior exact register build and scope](d-udi-equipment-screen.md).

This repository-only audit gives every already-reviewed ordinary equipment label in the selected cohort one owning fact and a clickable existing Products route. **It adds no finding or runtime row.** It covers the Products-purpose partition of the shared canonical release, not the other topics contained in that artifact. The [Trade ownership registry](c00-c01-trade-semantic-ownership.md), FDA weekly registration/listing proof, decisions, access holds, and other market products stay separate.

| Ownership or denominator | Count | Meaning |
|---|---:|---|
| Existing combined AccessGUDID register | 17 | 11 existing canonical findings and 6 existing supporting labels. This is not a company portfolio. |
| Ordinary equipment **label pairs** in this ownership audit | 9 | Exact primary DI and public key, plus a single owner. Do not interpret as nine distinct commercial models, products, physical units or manufacturing sites. |
| Existing canonical owners within the nine | 4 | Existing Stago evidence. Source receipt and register entry mirror the same fact; do not count them as additional findings. |
| Existing supporting owners within the nine | 5 | Destiny MAX, three other Tcoag equipment records and one HemoSonics analyzer. Existing supporting records, not canonical or acquired entities. |
| Other combined-register labels outside this equipment audit | 8 | Remain in their prior respective publication scopes. The one HemoSonics desktop viewer sharing the analyzer's title is not a second analyzer. |
| New primary source captures, admissions or canonical facts | 0 | Offline reconciliation of approved repository artifacts only. |

The two existing ordinary equipment records with the same STA R Max® brand retain separate DIs, public keys and as-filed model fields. In all nine reviewed ordinary equipment labels, the original catalogue number remains explicitly null; do not borrow model text or collapse label versions. Preserve originally reported labeler, issuing agency, device publication date, public record version and date, and the receipt's capture date. Every ordinary equipment pair has an existing matching two-selector receipt. The canonical projection pins its DI selector and the supporting projections retain both selectors; those are **proof surfaces**, not further identities or newly fetched bodies.

The registry keeps one Products semantic owner, an exact DI/public-key key and a specific primary view, the two admission roles, four source proof cohort paths, eight projection/receipt hashes, and an exact route for each owned record. Audit-only proofs stay outside the runtime import graph. The Products reader uses the public NIH/NLM AccessGUDID data; see [NLM terms](https://accessgudid.nlm.nih.gov/terms). NLM does not endorse or take responsibility for the application. This audit obtains no original body or contact, technical, clinical, GMDN, D&B, material or customs data. No compatibility, model equivalence, commercial availability, current authorization, ownership, operation or shipment inference.

## Offline replay

From this exact reviewed checkout (the registry pins physical input bytes):

```sh
node scripts/validate-ordinary-equipment-ownership.mjs
node --test tests/ordinary-equipment-ownership.test.mjs
```

The validator checks the logical route and direct imports, existing admitted pair set, separate DI and public-key uniqueness, exact field-level projection, original receipt selector URLs and matching byte digests, canonical claim ownership, and preservation of existing supporting routes. Changes to releases/projections or proof receipts must be re-reviewed before a new receipt is generated; `--emit` writes only a candidate receipt to stdout and cannot admit any new identities. This does not rerun original FDA/NLM access. A future C00 tranche can assign the same explicit ownership receipts to other eligible product evidence disjoint from this ordinary equipment scope.
