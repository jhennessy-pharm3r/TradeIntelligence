# D/I: remaining exact K-number decisions in the pinned legacy candidate list

[Master issue claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7334191177) · `dot/fda-remaining-exact-510k-archive-receipt` · source-only.

Reconciled 23 exact K-number decision candidates from the [35-row fixed legacy file](https://github.com/jhennessy-pharm3r/ImportDemo/blob/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf/data/stago/published/510k.json), separately from eight JPA ([first cohort](fda-premarket-identities.md)), three GGN ([later cohort](d-i-fda-ggn-decisions.md)), and one De Novo key **DEN180017** outside the 510(k) archive. Candidate membership comes from the unchanged, pinned ImportDemo Git object, not proof of current product coverage. Match exact K number, as-filed applicant text and device name, date, and primary product code; output one historical FDA decision per key with archive location and reviewed decision/type. All 23 match; 14 Traditional, 9 Special, each coded SESE. See [scope and precise archive locations](../../lanes/d-i-fda-other-510k/receipt.json). This is an exact reconciliation of **this list**, not a global Stago product or clearance claim. Additional direct FDA detail HTML pages were not captured for these 23 and are not credited as original-byte receipts.

The FDA original bulk ZIP from [FDA's downloadable 510(k) files](https://www.fda.gov/medical-devices/510k-clearances/downloadable-510k-files) is the same reviewed 2026-11-30 member, pinned separately from the candidate file. Read 101,425 pipe-delimited rows (excluding the header); use logical locator including header 1. Parsed 23 selected, accepted 23, rejected 0, unresolved 0 in this cohort; published to app 0. Neither prior cohorts nor the De Novo item are counted as new. Raw archives, people, contacts, addresses, methods, compositions, correspondence, current legal or commercial status, site/ownership/partner, cross-market, product REF/DI or any trade link are not retained or inferred. No runtime, pins or deployment change.

## Exact replay

Use a scratch directory for the original inputs. When FDA changes the moving archive bytes, a new review is needed. The matcher reuses the existing exact FDA archive adapter; no upstream edits.

```sh
git -C "$IMPORTDEMO" show d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf:data/stago/published/510k.json > "$ORIGINALS/legacy-510k.json"
curl -fL https://www.accessdata.fda.gov/premarket/ftparea/pmn96cur.zip -o "$ORIGINALS/pmn96cur.zip"
lane=lanes/d-i-fda-other-510k
python -B "$lane/replay.py" "$ORIGINALS" | cmp - "$lane/receipt.json"
FDA_OTHER_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```

Unit controls block changed inputs, wrong cohort or malformed/duplicate K keys, and FDA field/decision/type conflicts. Original replay compares all 23 adopted records and tested lookup locators. Next: independent exact-source review and a targeted Products integration update. Separately investigate the De Novo key at its own FDA source instead of treating it as a missing 510(k) record.
