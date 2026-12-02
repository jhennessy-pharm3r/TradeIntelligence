# D/E/I: Product and material evidence disposition, December 2, 2026

[Scope claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7356199665). An independently replayable source-only accounting of three different denominators and their current admission gates. **No new canonical product, material or original document admitted.** A discovery row, a source pointer, a licence, and a material fact have different grains.

## Legacy catalogue pointers: complete comparator accounting, not a new catalogue

Pinned ImportDemo `d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf` (read-only). Compare a literal five-digit REF, exact original PDF SHA-256 and printed PDF page against the existing canonical catalogue witnesses in `integrated-2026-12-02-1c67106a88e6`. The current canonical set has 57 previously published catalogue observations across 30 exact REF strings, including original files outside these comparators. Earlier [#3](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/3), [#15](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/15), [#17](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/17), [#19](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/19) and [#25](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/25) are historical bounds, not added or merged again; [#149](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/149) is a separate unresolved Australian rights/administrative case. The [hardware/Atlas integration](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/236) is already represented, not repeated here.

| Exact mutually exclusive pointer result | Dated catalogue observations | U.S. product-master rows |
| --- | ---: | ---: |
| REF + exact publisher file bytes + page match an already published pointer | 3 | 28 |
| Same file/REF but no published locator on the same page | 0 | 0 |
| Same byte-matched file; this exact REF is not in its published scope | 140 | 93 |
| No file fingerprint in the published catalogue set | 408 | 0 |
| Outside the published cohort's five-digit exact REF format (not an invalid manufacturer ID finding) | 13 | 8 |
| Total rows | **564** | **129** |
| Distinct literal REF strings, including other formats | 229 | 129 |

Original byte fingerprints are comparisons, not publisher permission. Each published exact pointer is an already reviewed witness; even a pointer match does not validate the discovery name, legal market or other fields. The remaining 561 and 101 comparator rows are not promoted by this check. Unmatched original bytes were not assumed inaccessible, and nonmatches remain unresolved for admission. This replay never reads the discovery name, contents, source-row description or composition fields for review or projects audit-member keys.

## SDS: corrected exact historical lookup coverage

Two separately verified original indexes support 118 pointers / 73 exact strings and zero individual direct URLs. See the [historical SDS receipt](sds-index-coverage.md) and the [aggregate #174 catalogue/access review](e-i-physical-accessory-documents.md). Compare only frozen exact strings with the historical three selectors. **One** selector occurs in the frozen index set; **two** are outside it as literal strings. Thus **72 of the 73 strings were not individually probed**, correcting the earlier provisional 70 in the hardware handoff. The six HTTP 503s are historical environment-observed responses across all three selectors and two portal-market selections, not six individual documents. Zero new requests, zero individual originals verified. No market, document-existence or material-absence inference. The older #174 manufacturer catalogue sample still has no item-level display-rights disposition; no new direct or alternate acquisition was attempted.

## Taiwan regulator administrative licence cohort

The [TFDA dataset 9576](https://data.gov.tw/en/datasets/9576), [Taiwan Open Government Data License 1.0](https://data.gov.tw/license), and two previously captured exact original `68_2.csv` archives are documented in the [independent original receipt](d-j-tfda-instruments.md). Attribution: Taiwan Food and Drug Administration, Medical Device License Data Set, November 30, 2026 archive. This is an aggregate scope analysis, not an official table or a republication of all filed records. Retained both archived bytes independently matched the pinned SHA; no new request needed.

- 105,218 structurally replayed data records. Select only the exact as-filed manufacturer string in that original; no aliases or related-company matching. **110** logical source rows / **57** distinct full printed licence IDs with exact date syntax. None of the 57 has divergent printed issue dates among the scoped duplicate rows. This is not a claim about any current, cancelled, valid, authorized or independently corroborated record.
- **12 rows/6 distinct IDs** revalidate already qualified ordinary instruments including original logical and physical locators. **98 rows/51 distinct IDs** remain **unassessed for product admission or material scope**. They are not presumed reagent licences or deduplicated products.
- Closed, administrative English-name equality screen for the three already published passive hardware names returned zero exact title matches within the 98 other rows. Name match alone, even if present, would not establish an exact REF or a named material. No ingredient, component, use, method, licence status, applicant or address fields were consulted; no other labels, IDs, date members or locator rows are published. The archive cannot justify adding a reagent or new material claim on this evidence.

## Hardware and next acquisition gate

Three REF-specific hardware insert observations from one previously reviewed **official index** remain distinct from original documents; no original hash or qualified product-specific requirement. The licensed regulator cohort provides no new joint exact REF / material / original edition witness. Commercial manufacturer catalogue link-only scope, use and supplier/procurement material remain out. Reopen only on an openly reusable authority-published administrative record that provides exact identity, independently defensible REF/family and date/locator, and expressly attests an ordinary nonhazardous hardware material if that detail is sought. Only safety-cleared minimum facts may proceed. Unclear or sensitive technical material remains unassessed; nothing is inferred from family labels or copied from manufacturer attachments.

## Replay and invariance

```sh
lane=lanes/e-i-product-material-disposition
# In a shallow checkout, fetch the historical Git object once before replay.
git fetch --no-tags origin d22564ec10d97ec7a0e204e6c05bbe0f71c3852a
python -B "$lane/replay.py" --upstream <bare-or-working-ImportDemo-checkout> \
  --tfda-first <retained-exact-archive-one> --tfda-second <retained-exact-archive-two>
python -B -m unittest discover -s "$lane" -v
npm run validate && npm test
```

The comparator always reads `d22564ec10d97ec7a0e204e6c05bbe0f71c3852a:public/data/release.json` (110 findings, 40 sources; SHA-256 `ac39e06fb10e47ce14a5e444659dcc628f0b8eaf7f5fbfc928a5ae39bda4a644`). It never falls back to the working-tree release. Without the Git object, pass `--historical-release <exact-archived-release.json>`; both paths enforce the same digest before processing the other inputs. The integration test optionally takes `DISPOSITION_CURRENT_ROOT` pointing to the separately pinned 122-finding checkout and verifies it can replay the 110-finding historical receipt and rejects the current bytes as an alternate input.

Requires the exact pinned original archive (a moving official endpoint is not an equivalent vintage) and exact Git object. Inputs stay outside the repository. The receipt has no raw or sensitive source rows. No runtime, canonical release, build, export, workflows, staging or Pages changes.
