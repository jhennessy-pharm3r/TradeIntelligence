# Lane D/I: FDA weekly ordinary-equipment cohort and UDI overlap

[Tracker claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7344235708) · `dot/ordinary-device-cohort-d2` · archived source cohort and Organization equipment reader, not a deployment receipt.

## Verified weekly coverage

Replayed the **exact four FDA original ZIPs**, independently captured and hash-audited for the December 1, 2026 [US equipment listing cohort](fda-exact-listing-cohort.md). Their member packaging dates are **November 30, 2026** (unzoned, distinct per file). The [FDA file layout](https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/establishment-registration-and-medical-device-listing-files-download) and [JPA classification reference](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPCD/classification.cfm?ID=JPA) are audit aids. A code alone does not establish ordinary nonconsumable equipment. Only a reviewed administrative-label allowlist plus exact source identifiers is admitted; technical configuration labels are not retained.

Expanded from one FDA registration key to **all seven independently corroborated exact FEI / REG_KEY / address-type F anchors** in the [identity receipt](c-fda-identity-receipt.md), preserving original row locators. The archive is one fixed weekly snapshot. FEI identifies a filed establishment relationship; its recorded country is not a market claim, proof of operations, or independent manufacture/ownership/role evidence.

| Grain or disposition | Count |
| --- | ---: |
| Distinct scoped FDA registration-listing IDs across seven registration keys | 288 |
| Distinct FDA FILE IDs in those listing relationships | 286 |
| FILE IDs shared across two relationships, not collapsed into one registration relationship | 2 |
| Exact distinct FILE ID / product-classification pairs in original code member | 313 |
| Previously admitted ordinary-equipment listing relationships, not repeated | 12 |
| New exact reviewed registration-listing relationships, considered only for separately reviewed supporting evidence | 11 |
| Sole-JPA listing relationships held because equipment scope was not established | 2 |
| Mixed-code, including JPA, outside reviewed scope | 2 |
| Other classifications not assessed, not presumed ineligible or absent | 261 |
| Scoped relationships missing an exact FILE ID/classification join | 0 |

Dispositions for the 288 relationships reconcile: **12 + 11 + 2 + 2 + 261**. The **11 new** are **seven relationships under 3001573851 (Gennevilliers)** and **four under 3003943960 (Lemgo)**. Eleven filed name observations / eight distinct strings survive the explicit allowlist; exactly six other alias rows on the selected keys are not projected. Identical names never join records across FEIs or source grains, and distinct listing IDs are not necessarily distinct products. No substantive record/data column other than the named source keys, filed establishment identity and address country, safe filed labels, sole class identifier, digest/date/locator and coverage fields is retained. No new approval, registration status, availability, physical production, ownership, supplier, device equivalence, exact UDI/510(k)/REF crosswalk, material or trade inference.

Archive member logical data records: Registration 45,129; registration_listing 339,783; Listing_PCD 331,020; Listing_Proprietary_Name 739,644. Record locators include the header and respect FDA pipe-delimited quoting. The archived bytes/CRC32, source URLs, digest and snapshot timestamps are in the [machine-readable receipt](../../lanes/d-ordinary-equipment-cohort/receipt.json). FDA's [Website Policies, “Linking to or Copying Information on the FDA Website”](https://www.fda.gov/about-fda/about-website/website-policies) document FDA website reuse with exceptions; this projects only attributed factual administrative data, not archives, regulator logos, personnel fields, or protected documents. FDA does not endorse the app.

## Frozen UDI denominator and a scope hold

Exact two-field overlap uses all **162 distinct DI / public record-key pairs** in frozen ImportDemo `d9f53ce` `data/stago/udi/catalogue.json`. It is a discovery comparator, not a company portfolio or a listing denominator. **17 exact pairs** were previously verified (11 canonical release entries plus six distinct supporting entries). **Two** scoped ordinals held (16 and 35), **three** deliberate narrow exclusions (36, 110, 117: configuration-specific tag or non-equipment/mixed scope), and **140** not assessed; all 162 reconcile. No new UDI is admitted by this batch.

For the new hold at discovery ordinal 35, two exact selector URLs each returned HTTP 200 in two captures on December 2, 2026; all four original bodies were 2,768 bytes with SHA-256 `521364863c9fd45b794451a582551710b57e04f0582f24fa709ed501685e062f`. The exact [DI](https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di=03607450589788) and [public key](https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?record_key=791154e7-f8f0-4a55-b811-bdbdeb55dc75) matched, but the original had no equipment-scope descriptor. Do not qualify or merge with an FDA listing on a title, model or code alone. No content from the held record is in the machine projection. [NLM AccessGUDID source terms](https://accessgudid.nlm.nih.gov/terms) apply; no GMDN, D&B, addresses, personal contacts or clinical/technical data reproduced. The comparator is original Git bytes, not runtime-linked upstream data.

## Replay and integration handoff

```sh
lane=lanes/d-ordinary-equipment-cohort
PYTHONDONTWRITEBYTECODE=1 python "$lane/replay.py" \
  --upstream /path/to/frozen/ImportDemo --archives /path/to/verified/fda-weekly \
  --check "$lane/receipt.json"
FDA_COHORT_ARCHIVES=/path/to/verified/fda-weekly IMPORTDEMO_EXACT_CHECKOUT=/path/to/frozen/ImportDemo \
  PYTHONDONTWRITEBYTECODE=1 python -m unittest discover -s "$lane" -v
```

Without original archives, the unit/projection invariants still run and the expensive replay is marked skipped. Reproducibility uses the exact archived vintage, not whatever the current FDA weekly endpoints serve. Future refresh must find and report updated bytes/schema/deletions separately, then re-review new scope, rather than overriding the pinned identities. The output contract is a stable, reusable per-FEI listing relationship plus independent source/coverage arrays. The shared Organization listing reader now shows the original 12 U.S. rows and the two newly admitted equipment cohorts under resolved, exact FDA FEI details. It checks the registration ZIP digest, FEI, registration key, F-row locator, filed country and filed name before rendering. No cohort is shown on unassessed or unresolved facilities; no zero listings are inferred. Package and retrieval dates are shown separately. Selected filed labels and locators are readable offline; optional audit links preserve the exact source path. There is no product crosswalk, new route, canonical metric/export change, workflow, Pages or upstream change. The app integration is not a production deployment claim.
