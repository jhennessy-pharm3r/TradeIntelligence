# Six published FDA refusal archive snapshots: bounded manufacturer screen

The December 5 publisher editions of the three early national archives were retrieved twice each from the FDA's ordinary public downloads on December 9, 2026 UTC. The two captures per period matched byte for byte. Each edition has different archive and member hashes from the original previously pinned audit. The prior receipts remain separate; this update does not silently replace an earlier provenance locator.

| Earlier archive refresh | Distinct line keys | Refusal date bounds | Unusable manufacturer FEIs |
| --- | ---: | --- | ---: |
| [2002–2006](https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2002-2006.zip) | 91,411 | 2002-01-01 to 2006-12-29 | 65 |
| [2007–2010](https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2007-2010.zip) | 68,110 | 2007-01-03 to 2010-12-31 | 456 |
| [2011–2013](https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2011-2013.zip) | 129,639 | 2011-01-03 to 2013-12-31 | 929 |

An independent SQL replay across these three, the separate [recovered 2014–2023 originals](g-i-us-fda-national-refusal-gap-recovery-2026-12-09.md) and [November rolling archive](g-i-us-fda-refusals-nov-2026-rolling-screen-2026-12-09.md) verified **565,620 distinct line keys** in six disjoint published source versions. The first and last recorded refusal dates in this collection are January 1, 2002 and November 22, 2026. Do not add older versions of the same periods or the scoped legacy report subtotals.

The manufacturer-FEI screen contains 10 selected and 30 candidate IDs. It reproduces only two matches already shown in the app: the Taverny line dated July 13, 2012 and the Tcoag Ireland line dated April 21, 2026. It does not admit another finding, prove no company-wide refusals, attest to historic corporate continuity, or verify trading partners, shipment counts, importers or a refusal rate.

## A potential Milenia name match remains out of scope

The earlier file prints Milenia Biotec GmbH, FEI 3003167630, on July 19, 2004. The stated code 54GYY01 is a broad bovine by-products/extracts classification; it is not a determination of an exact ingredient, a finished diagnostic kit, or a Stago product. Australia's original [ARTG 373511](https://www.tga.gov.au/resources/artg/373511) and [ARTG 394692](https://www.tga.gov.au/resources/artg/394692) separately name Diagnostica Stago Pty Ltd as sponsor and Milenia Biotec GmbH as manufacturer, with register dates August 25, 2021 and August 25, 2022. Those later dated product roles do not prove this manufacturer's corporate affiliation to Stago in 2004 or that this refused line is tied to either Australian record. Keep it as a held name lead, not a Stago refusal, authorized importer, supply-chain relationship or material observation.

[Early archive receipt and reproducible parser](../../lanes/g-fda-full-refusal-archive-screen-20261209/pre2014-receipt.json) and [independent six-vintage reconciliation](../../lanes/g-fda-full-refusal-archive-screen-20261209/six-archive-reconciliation.json) retain original archive/member fingerprints and narrow scope. No raw source rows or company addresses are redistributed. Canonical release, export counts, map, manufacturing links and current availability stay unchanged.
