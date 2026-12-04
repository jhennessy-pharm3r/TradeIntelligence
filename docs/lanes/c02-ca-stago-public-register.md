# C02 — Stago Canada, bounded government-register coverage and rights gate

**No Canadian legal identification, address, ownership or status is admitted.** The [prior corporate-history receipt](b-h-i-stago-canada-group-history.md) preserves first-party establishment year 2008 and the issuer's distinct relationship wording. Those corporate statements are not independently corroborated as legal registration or active operations by the results below. No data changes or runtime implementation are part of this source-only lane.

## Open federal business-corporation snapshot

The [ISED Corporations Canada open dataset](https://open.canada.ca/data/dataset/0032ce54-c5dd-4b66-99a0-320a7b5e99f2) specifically excludes provincial, territorial, financial and other separately governed corporations. We checked only its two ordinary **Canada Business Corporations Act** partitions (active; inactive/dissolved), in both English and French; this is not all corporate regimes. These parallel language editions are controls, not different populations to add.

| Legal-scope file group | English rows | French rows | Exact normalized STAGO word token, either name field |
| --- | ---: | ---: | ---: |
| Active CBCA business corporations | 646,285 | 646,285 | 0 in each edition |
| Inactive/dissolved CBCA business corporations | 843,126 | 843,126 | 0 in each edition |

The independently defined predicate was the exact word token STAGO in either official corporate-name column, with case, diacritics and punctuation normalized and each source row counted once. No registered-name alias is assumed or screened separately. Two active-file and one inactive-file non-word substring exceptions per language did not meet the word boundary and are not disclosed. The explicit Air Canada control matched one active and two inactive rows in each language edition, demonstrating that the official name fields were actually evaluated; this asserts no relationship to the target. Zero malformed rows. This is a **dated bounded negative**: records may be registered under other names, another federal regime, or a provincial/territorial registry. No federal, Ontario, or national nonexistence claim.

The capture date is 2026-12-03 UTC. The [machine receipt](../../lanes/c02-ca-stago-public-register/receipt.json) separately pins exact raw byte SHA-256s, HTTP `Last-Modified` headers and the catalogue's prior resource timestamps. Each of four body hashes and counts was verified against a second streaming read (no archived downloads in Git or local bulk copies retained). The Canadian federal catalogue labels this dataset [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). No address, individual or unrelated-company fields are reproduced.

## Health Canada: different programs, different evidence

- The [OGL-licensed MDALL Company API](https://open.canada.ca/data/en/dataset/c801a084-210b-4cd2-8513-26a00b66eb6f) is not an incorporation register or the Medical Devices Establishment Licence search. The only lookup retained is the distinct French positive control **103099, DIAGNOSTICA STAGO SAS**, country field **FR**, already independently established by the [prior official MDALL evidence](d-j-ca-mdall-equipment-receipt.md). Two reads of its exact [documented company selector](https://health-products.canada.ca/api/documentation/mdall-documentation-en.html) returned byte-identical responses. This is a provenance control, not Canadian MDALL coverage, a new identity, or a cross-program bridge. No product rows were queried.
- The public [MDEL establishment search](https://health-products.canada.ca/mdel-leim/) is outside this data packet. It links the [Canada.ca Terms](https://www.canada.ca/en/transparency/terms.html), whose commercial redistribution provision requires prior permission unless otherwise specified. No MDEL-specific open licence was established, and the MDALL company-data licence does not clear MDEL web content. **Link only.** No result, query selector, alias, status, address, identifier or other field derived from MDEL is retained here. No authorization, ownership or current operations inference is made.
- The [federated Canada's Business Registries FAQ](https://ised-isde.canada.ca/cbr-rec/faq) expressly prohibits automated searching, copying or scraping. It was not queried. No independently replayable, openly reusable provincial identity record has been established in this lane.

## Replay

The original federal bytes are larger than the application. Verify only a current HTTP response that reproduces the already reviewed exact SHA and counts (a new version requires re-review). For each of the four receipt-listed federal URLs, stream independently without a disk copy:

```sh
set -o pipefail
lane=lanes/c02-ca-stago-public-register
curl -fsSL --max-filesize 200000000 "$EXACT_FEDERAL_URL" | python -B "$lane/replay.py" federal "$EXACT_FEDERAL_FILENAME" -
python -B "$lane/replay.py" mdall "$MDALL_CAPTURE_A"
python -B "$lane/replay.py" mdall "$MDALL_CAPTURE_B"
CA_STAGO_MDALL_ORIGINALS="$MDALL_CAPTURE_A:$MDALL_CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```

Every federal stream verified, both exact reads of the independently sourced MDALL France control verified, and five local tests passed. A positive registry identity should not be admitted without its own original eligible publication, scope checks and independent review.
