# D/I handoff: three exact U.S. FDA GGN 510(k) records

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7333940576), branch `dot/fda-ggn-exact-decisions-receipt`. Source-only expansion, no runtime or deployment change.

Three legacy GGN candidate keys at the fixed [ImportDemo source path](https://github.com/jhennessy-pharm3r/ImportDemo/blob/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf/data/stago/published/510k.json) agree exactly on applicant, device name, calendar date and product code with both the original FDA archive and each direct FDA record. The legacy file scopes the candidates; it is neither FDA evidence nor a current product list. The bulk archive and the record pages are two formats of one issuer, not separate decisions.

| Decision record | FDA date | Original archive logical record, counting header |
| --- | --- | ---: |
| [K010324](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K010324) | 2001-04-09 | 3,563 |
| [K010350](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K010350) | 2001-04-09 | 3,586 |
| [K120014](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K120014) | 2013-03-14 | 39,069 |

All three are Traditional submissions and show Substantially Equivalent (SESE), a dated 510(k) decision, not a current legal or commercial status. The exact applicant is as filed. No clinical performance, methods, composition, current availability, legal ownership, site, partner, shipment, tariff or exact REF/UDI association. The product code alone does not link the three to one commercial product. Only attribution and selected public factual fields are retained. No original HTML/archive, labels, clinical material or decision PDFs, contacts or other FDA rows are included.

## Reproducible verification

The [source receipt](../../lanes/d-i-fda-ggn-decisions/receipt.json) pins each original page SHA-256 and its URL, the [original FDA ZIP](https://www.accessdata.fda.gov/premarket/ftparea/pmn96cur.zip) (two matching fetches), and member date, CRC and length. Parsed 101,425 archive rows, selected and reconciled 3, rejected 0, unresolved 0, published to app 0. The remaining 32 candidates were outside this cohort, including the previously covered JPA subset; they are not newly validated.

Save FDA originals using the exact names and URLs in the receipt in a scratch directory. When FDA changes source/archive bytes, fail closed rather than silently replaying a new vintage. Read the legacy file directly from the pinned Git object; no edits to ImportDemo.

```sh
git -C "$IMPORTDEMO" show d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf:data/stago/published/510k.json > "$ORIGINALS/legacy-510k.json"
lane=lanes/d-i-fda-ggn-decisions
python -B "$lane/replay.py" "$ORIGINALS" | cmp - "$lane/receipt.json"
FDA_GGN_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```

Next: independent exact-original review, then a bounded app projection if approved through normal integration review. Do not broaden identifiers or attachment access or count the HTML and archive forms as separate decisions.
