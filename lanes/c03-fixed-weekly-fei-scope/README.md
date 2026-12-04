# C03: Exact historical FEI cohorts against one fixed weekly Registration file

This is a source-only denominator check for the historical manufacturer reader.
It uses the same public [FDA Establishment Registration and Listing file](https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/establishment-registration-and-medical-device-listing-files-download)
already pinned in the [original-coverage audit](../../docs/audits/stago-original-coverage-recheck-2026-12-03.json)
and [exact listing parity receipt](../d-fda-listing-parity/receipt.json). No new
original or FDA query is needed. The source package date was November 30, 2026
(unzoned). It is not an individual FDA record date, historical role date, or
import date.

| Existing review cohort | Exact FEIs screened | Distinct FEIs with a literal aligned source-field match | As-filed address type F rows | Other as-filed address rows |
| --- | ---: | ---: | ---: | ---: |
| Historical manufacturer selection | 10 | 7 | 7 | 4 |
| Candidate group covered in the older registry check | 22 | 0 | 0 | 0 |
| Candidate group omitted from the older registry check | 8 | 0 | 0 | 0 |

The four other address rows repeat FEI and registration keys already observed
in the F-address row set; the 11 rows still represent seven exact keys in the
fixed package, not 11 distinct establishments or operating facilities.
Only the aligned FEI_NUMBER field counts as a match; a name or similar number
does not establish an identity.

The package had 45,129 nonblank logical records. 45,128 aligned records were
screened, including one record with an extra trailing empty field. The remaining
row, logical locator 12,837 counting the header, has 16 fields against an
expected 15 and **remains excluded**. It has no literal numeric token matching
the selected 10 or either candidate stratum (22/8); this narrows the exact-token
scope effect of the quarantine, not the cause of the malformed row or its
identity. The three unmatched selected FEIs and 30 unmatched candidates are
no matches in this fixed package under this exact field test, not an absence
of company registration, product, facility, ownership or trade. They do not
change any weekly role claim, historical import occurrence, or archive gap.

The [counts-only receipt](receipt.json) emits no individual FEIs, registration
keys, names, address details or source rows. Source: U.S. FDA public
administrative Registration file and [FDA reuse policy](https://www.fda.gov/about-fda/about-website/website-policies).
No runtime, source-rights, canonical, export, release or workflow change.

```sh
lane=lanes/c03-fixed-weekly-fei-scope
python3 -B "$lane/reconcile.py" --registration "$C03_FIXED_REGISTRATION" | diff - "$lane/receipt.json"
C03_FIXED_REGISTRATION="$C03_FIXED_REGISTRATION" python3 -B -m unittest discover -s "$lane" -v
```
