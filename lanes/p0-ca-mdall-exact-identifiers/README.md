# Canada identifier corroboration: one analyzer, two historical BioCytex kits

This source-only receipt adds identifiers for three previously verified Canada licence–device records. The original endpoints were read twice on December 8, 2026 UTC. Each pair matches byte-for-byte. It does not change Product 360 counts, published data, exports, regulatory assessments or shipments.

| Health Canada licence / device | As-filed device label | Filed identifier | Identifier added | Identifier end date |
| --- | --- | --- | --- | --- |
| 68819 / 214096 | KC4 DELTA - INSTRUMENT | N04000 | 2005-07-11 | Not supplied |
| 92654 / 597760 | CY-QUANT VASP/P2Y12 | 7502 | 2014-01-22 | 2015-11-03 |
| 93112 / 794716 | PLT VASP/P2Y12 | 7014 | 2014-04-08 | 2015-11-03 |

**KC4 Delta:** the Canadian MDALL label identifier and the U.S. AccessGUDID version/model field print the same N04000 string. Preserve the separate Canadian licence/device IDs and U.S. primary DI 05391521421012. The U.S. catalogue field is null; a direct Canadian lookup for the literal U.S. DI yielded an empty array, not evidence of an absent product or Canadian DI. Both source roles are kept as filed. A shared model string does not prove identical configurations, market authorization, availability, a manufacturing site, or a shipment. The Brazilian filing is not matched by model.

**BioCytex:** the publisher catalogue independently prints *CY-QUANT VASP/P2Y12* with 7502 and *PLT VASP/P2Y12* with 7014. The two old Canadian records are distinct and both show an identifier end date. The catalogue corroborates literal name/reference pairs only; it does not establish a replacement, licence continuity, current Canadian status, or identical kit composition. No publisher page contents, images, private details or original bodies are redistributed.

Canada: Health Canada — Medical Devices Active Licence Listing; contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). The U.S. source is [NLM AccessGUDID](https://accessgudid.nlm.nih.gov/); publisher catalogue evidence is a factual name/reference comparison. Canonical URLs, byte sizes and fingerprints are in [pins.json](pins.json), with normalized observations in [receipt.json](receipt.json).

For replay, retrieve each pin twice and save as its key followed by .1 and .2 in an original-response folder (outside the repository). Keep the exact prior [company cohort](../p0-ca-mdall-licence-cohort/receipt.json); a changed response requires new review.

```sh
lane=lanes/p0-ca-mdall-exact-identifiers
python -B "$lane/replay.py" lanes/p0-ca-mdall-licence-cohort/receipt.json ORIGINALS --check
```
