# C02: HemoSonics exact SEC filing-index denominator

**Source-only company identity and public index dates.** The official SEC EDGAR submissions API identifies **HemoSonics, LLC**, CIK **0001495388**, by its conformed filer name. The named CIK was not previously tracked in the source evidence at the checked baseline `01c775d`. The cohort is exactly what this one captured SEC submissions response lists; no additional history chunks are referenced. This is not a statewide or federal business registration, an FDA FEI crosswalk, affiliation, named parent, ownership, operating site, activity, or verified trading role. It does not establish complete historical filing or transaction coverage.

The [receipt](../../lanes/c02-us-hemosonics-edgar-index/receipt.json) preserves five distinct Form D accessions on four filing dates (**2010-06-28 through 2017-02-14**). Both **2016-08-19** accessions remain separate; the SEC source assigns accession **0001495388-13-000001** filing date **2013-06-11** while its separate acceptance timestamp is **2013-06-10T22:01:46.000Z** as supplied. Do not substitute or recompute either clock. Report date was blank for all five and remains unknown. The index dates are not incorporation, relationship-effective, transaction, or first-public-availability dates. The form code describes filing class only.

**Capture and authority.** Two normal direct anonymous requests to the documented [SEC EDGAR submissions API](https://www.sec.gov/search-filings/edgar-application-programming-interfaces) on **2026-12-04 UTC** returned one exact pair of byte-identical 2,008-byte index bodies; HTTP 200 was author-observed. Independent offline replay checks retained bytes, not status. The [SEC reuse FAQ](https://www.sec.gov/about/webmaster-frequently-asked-questions) covers government-created website materials and public EDGAR content; this projects only government index metadata. Attribute U.S. Securities and Exchange Commission, EDGAR; respect [fair-access limits](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data). No original response, underlying filing contents, filing document URLs, addresses, contacts, people, amounts, technical details, canonical claims, exports or runtime rows are included. No conclusion about the content or disposition of any filing.

```sh
lane=lanes/c02-us-hemosonics-edgar-index
python -B "$lane/replay.py" "$CAPTURE_A/CIK0001495388.json"
python -B "$lane/replay.py" "$CAPTURE_B/CIK0001495388.json"
HEMOSONICS_EDGAR_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```
