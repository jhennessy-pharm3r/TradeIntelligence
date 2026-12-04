# P0 HemoSonics historical filing-to-portfolio evidence

This offline reconciliation assigns one disposition to each of the three exact HemoSonics FDA directory rows already reviewed for FEI `3014240198`. It compares the existing FDA listing receipt, FDA decision receipts and the public edge array of the pinned portfolio audit in both directions. The matching basis is exact FDA application namespace, scoped directory ID and already-reviewed QFR product code. The portfolio ordinal is only a locator in its pinned upstream cohort, not a new product identity. The role is the FDA archive's as-filed type 5 on each listing; the archive's member packaging date, November 30, 2026 (unzoned), is not a filing date, role-effective date or historical decision date.

| Exact directory ID | As-filed application | Portfolio listing / decision locators | Separately reviewed historical decision |
| --- | --- | --- | --- |
| `registration-index-0337` | `DEN180017` | 337 / 24 | De Novo, March 12, 2019 |
| `registration-index-0336` | `K201513` | 336 / 25 | 510(k), August 21, 2020 |
| `registration-index-0335` | `K213917` | 335 / 26 | 510(k), November 29, 2022 |

Three existing historical filing evidence edges resolved (two 510(k), one De Novo); zero new decisions, standalone instrument identities, catalogue admissions or variant edges. Each of the six portfolio locators is unique across the pinned public edge array in its own namespace. An apparent overlap by company, trade name or ordinary-device classification is not an edition/REF-to-SKU link. This does not establish affiliation, ownership, manufacture at an operating site, current status, market or trade. It is not an all-product scan or original-byte FDA refetch.

The [catalogue handoff](../../docs/lanes/p0-stago-group-brand-catalogue-capture.md) reports 16 structural reference matches on the international HemoSonics catalogue page within a separate 158-observation brand discovery cohort. It does **not** clear reuse or admission. The catalogue crosswalk is **held/not assessed**, not “searched and found none”. This replay pins the handoff but does not read, compare or reprint the held catalogue identifiers or original pages. A later variant edge would need a permitted dated original edition and a public source assertion explicitly connecting the exact edition/REF to the exact typed counterpart, with roles recorded separately.

## Provenance and replay

- [FDA registration and listing download and layout](https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/establishment-registration-and-medical-device-listing-files-download), [scope and archive replay handoff](../../docs/lanes/c04-hemosonics-fda-listing-application-role.md), and the [FDA website reuse and third-party boundaries](https://www.fda.gov/about-fda/about-website/website-policies). This receipt attributes minimal FDA administrative facts without reproducing original files, product technical descriptions, addresses or people.
- [De Novo receipt](../d-i-fda-den180017/receipt.json), [510(k) receipt](../d-i-fda-other-510k/receipt.json) and [public portfolio audit](../../docs/audits/stago-full-group-portfolio-2026-12-04.json). No UDI observation, private input, unapproved catalogue reference or new network request is used. Duplicates, near keys, locator collisions, incorrect roles/decision scope and evidence-pin changes fail closed.
- [Machine-readable receipt](receipt.json) is a source-only review aid; no app, canonical, export, tracker, deployment or upstream repository change.

From the repository root (`python` 3.10+):

```sh
lane=lanes/p0-hemosonics-portfolio-evidence
python -B "$lane/replay.py" | cmp - "$lane/receipt.json"
python -B -m unittest discover -s "$lane" -v
```
