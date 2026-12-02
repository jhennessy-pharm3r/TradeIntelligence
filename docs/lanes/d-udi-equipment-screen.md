# Exact U.S. AccessGUDID device identity register

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7345164100). D/I uses the frozen discovery comparator also used by the [FDA weekly listing cohort](d-ordinary-equipment-cohort.md), but a public device identifier is not a weekly listing, SKU, manufacturer mapping or cross-market match.

## What is independently approved

The [ImportDemo discovery inventory](https://github.com/jhennessy-pharm3r/ImportDemo/blob/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf/data/stago/udi/catalogue.json) is pinned by commit and SHA-256. Its 162 pairs reconcile as:

| Publication treatment | Exact discovery pairs |
| --- | ---: |
| Previously approved: 11 canonical and 6 supplemental | 17 |
| Review leads held for scope or source proof | 2 |
| Previously excluded | 3 |
| Operator-screened only; not independently verified | 18 |
| Not assessed for publication | 122 |
| Total (not a company portfolio or product count) | 162 |

**No new device identity is approved or published by this increment.** The original operator capture reported 20 exact pairs (40 public responses) with matching hashes; no eligible original bodies were available to independent review. That observation is retained as a historical non-identifying receipt, not promoted to proof. The independent review reproduced the FDA [classification archive](https://www.fda.gov/medical-devices/classify-your-medical-device/download-product-code-classification-files) fingerprint and 7,106 distinct codes. Classification is not an exact device identity check, applicable approval, or authorization to use the AccessGUDID dataset. Any reassessment of withheld evidence must first establish an approved independent verification path. No additional source requests were made in this revision.

## Offline reproduction and product behavior

```bash
lane=lanes/d-udi-equipment-screen
PYTHONDONTWRITEBYTECODE=1 python3 "$lane/replay.py" --upstream "$IMPORTDEMO_READ_ONLY"
IMPORTDEMO_EXACT_CHECKOUT="$IMPORTDEMO_READ_ONLY" \
  PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s "$lane" -v
```

This uses an existing read-only Git comparator and reconstructs the approved runtime from exact DI/public-key pairs and reconciled coverage counts. It does not download sources, reconstruct withheld details or claim new verification. Original archive bodies, operator candidate labels and identifiers, regulated materials, contact data, D&B and GMDN are absent from the bundle.

The existing Products AccessGUDID section consolidates the 17 previously approved records in the U.S. evidence view. It searches exact DI/key and literal filed fields; labeler filtering compares only repository-verified names as filed. Broad views show compact disclosures and narrow results open the source record. Existing canonical items optionally link to their exact existing finding, with no additional claims, metrics, exports, routes or deployment. The source detail preserves each available original proof distinctly: 11 existing canonical DI-selector pins and six existing dual-selector source receipts. Device publication, public version and capture dates are separate. No location, affiliation, commercial availability, equivalence, material contents or shipment is inferred.

The reader credits the National Library of Medicine (NLM), NIH, HHS, makes no NLM endorsement/responsibility claim, and links the [AccessGUDID Terms of Use](https://accessgudid.nlm.nih.gov/terms).
