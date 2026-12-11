# ExpertCor: exact search boundary in one official EUDAMED extract

The original [European Commission full device extract](https://api.datalake.sante.service.ec.europa.eu/eudamed-udi-full?format=csv&api-version=v1.0), last-modified December 9, 2026 UTC, is the same size and SHA-256 as the previously verified [EUDAMED source](d-i-eudamed-identity-comparison-2026-12-10.md). The offline replay covered all 8,156,374 rows with 60 fields. It checked exact primary/basic DI, reference and model values 01306, 01494, and 00864608000226, and the ExpertCor token in trade or device name.

Across the full extract there were three rows printing reference 01306, one printing reference 01494, and two printing model 01306. These are field-level results, not countable distinct devices; none had a manufacturer string matching the named Stago/DSRV group screen. The exact North American DI and ExpertCor name token produced no matches in the checked fields. No identities from the reference-only collisions are retained. The source labels checked do not exhaust every legal-name variant.

The screen does not establish EU availability, a present authorization, or a legally complete device portfolio. It does not negate the separate manufacturer catalogue observations, fill a U.S. device record, link the global catalogue reference to a U.S. DI, or add product, material or trade claims. No raw extract, third-party records or app changes.

Replay with `python -B lanes/d-i-expertcor-eudamed-boundary-20261211/replay.py EXTRACT.csv.gz --expect lanes/d-i-expertcor-eudamed-boundary-20261211/receipt.json`.
