# F/I: Dated U.S. ordinary-device administrative evidence

[Master tracker #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7356186554) · branch `dot/f-us-dated-administrative-cohort` · initial test base `d22564ec10d97ec7a0e204e6c05bbe0f71c3852a`. Extends [merged #175](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/175) and its [original source handoff](f-us-administrative-evidence-screen.md), not a second screening engine. Prospective tested branch, not a deployment.

## What this batch adds

**Four existing topics, nine existing checks, no new assessment types**: FDA registration vs approval, FDA 510(k) decision vs number and exact-device scope, FDA AccessGUDID identity, and three CBP invoice-record attributes. The first, second and fourth topics now support four separately verified eCFR dates each. AccessGUDID remains a single agency-reference capture, December 2, 2026, with the page's separately printed content date, not a legal text or effective date. FDA explanatory pages are marked context-only in the three rule-text topics; a later page capture is not retroactive evidence. Evidence choices (reported available, different document, missing, conflicting) still report gaps rather than decide applicability, classification, clearance, compliance, duties or permits. Unknown, non-U.S., actual-device, unlisted exact day, unexpected field and unknown value return no checks or version. An exact day does not pass absent facts. No private user inputs persisted or transmitted, no remote runtime fetch.

**Sixteen primary original files admitted for this extension:** 3 official annual GovInfo section XHTML files, 12 editorial eCFR Versioner original XML files from independently requested exact date/section selectors, and one digitized 1977 Federal Register issue archived by U.S. Fish and Wildlife Service. Retained originals off-repo. The replay emits only hashes, byte sizes, publishers, dates, section references and audit URLs. The earlier #175 captures and scopes remain retained. No raw text or source copies are distributed. See [GovInfo CFR guidance](https://www.govinfo.gov/help/cfr) and [eCFR editorial status](https://www.ecfr.gov/on/2026-11-27/title-21/chapter-I/subchapter-H/part-807/subpart-B/section-807.39). Attributed factual summaries only.

| Provision | Official annual edition (revised as of) | Exact editorial observations |
| --- | --- | --- |
| 21 CFR § 807.39, registration versus approval | 2025-04-01, Title 21 vol. 8 | 2025-04-01; 2026-04-01; 2026-11-27; 2026-11-30 |
| 21 CFR § 807.97, 510(k) decision-versus-approval reference | 2025-04-01, Title 21 vol. 8 | same four exact days |
| 19 CFR § 141.86(a)(3), (4), (10), selected invoice attributes only | 2025-04-01, Title 19 vol. 2 | same four exact days |

The official annual revision date is not the publication or effective date of the regulation. All four eCFR XML bodies match byte-for-byte within each of the three sections; independently match the three scoped passages against the annual CFR. The requested editorial date is encoded in the request URL, not the XML payload. Agreement on four sampled days establishes neither all intervening days nor the current continuous legal effective interval. **Six attempted sources withheld:** 2026-12-01 eCFR selectors returned HTTP 404 for all three; three 2026 GovInfo section paths returned empty bodies. No retries, negative legal inference, future dates or missing-coverage substitute. The latest exact editorial point admitted is 2026-11-30, not a claim about today.

**Actual original FDA issuance dates:** Federal Register vol. 42 no. 163 issued **1977-08-23** (issue-cover physical page 1); Docket 76N-0355 original FDA final rule had a stated effective date of **1977-09-22** (printed 42520, PDF page 194). § 807.39 is on printed 42528 (physical page 202); § 807.97 is on printed 42530 (physical page 204). Put this metadata in the two FDA audit disclosures only. No inference about intervening amendments or historical applicability, and the historical effective date does not unlock a scenario. CBP original effective date and any uninterrupted interval for the reviewed wording are unverified.

## Hardware context, not a product-rule app

The public supporting hardware register already shows four inert material observations across three exact accessory REFs. It now links to the generic U.S. evidence checklist, with **no accession, model, material, origin, date, quantity, saved state, analyst query, or actual eligibility transferred**. Vietnam official-index context is not U.S. applicability information, an invoice, a graded composition, an authorization, a same-device/marketing decision join, or a requirement conclusion. Return with Back to the pre-existing filtered source rows. No newly added material, product, related-record edge, canonical record, export/schema/count changes.

Seven existing specialist authority pointers remain overview-only (DEA, APHIS, USFWS/CITES, CDC, EPA, PHMSA/DOT, OFAC). No executable checks, material selection, operational triggers, exemptions or technical pathways for these specialist domains. No FDA role-screen, labeler-screen, Canada, France, Atlas or workflow edits.

## Replay and tests

```sh
# Read retained exact originals listed in dated-reference.json; Python standard library and pdftotext only.
python -B lanes/f-administrative/replay-dates.py "$ORIGINALS" --check lanes/f-administrative/dated-reference.json
node --test tests/administrative-evidence-screen.test.mjs lanes/f/screen.test.mjs
npm run validate && npm run build
npx playwright test tests/administrative-evidence-screen.spec.ts tests/fda-role-screen.spec.ts tests/udi-labeler-screen.spec.ts
```

Replay uses exact single sections, printed annual metadata, selected § 141.86 (a) paragraph anchors (avoids reusing paragraph numbers in another subsection), scoped text comparisons and final-rule printed/physical page checks; rejects mismatches, empty inputs and later raw changes. Browser assertions exercise real responsive widths, hardware register → no-prefill checklist, covered archive and latest date/version display, exact citations, missing-present-conflict outcomes, unsupported dates on both sides, and native Back to the exact hardware filter while offline. This is local engineered browser QA, not real participant/device or compliance verification.

## Earlier draft disposition

#175 merged at `5748b6f099535a74b2def036b1a72d6bb5e43da5`. #8, #11 and #14 are historical overlapping drafts and should be closed as superseded after confirming no unlanded unrelated scope. The exact 4-role `lanes/f/rules.json` Git blob `7ca4eaf0b66bc398cbf429fc4b502e3c27eefa92` is identical on main and all three heads; the #11/#14 role-browser test Git blob `351a8d3b405ddf593c7c0ee98688005e931edff4` is also identical on main. Main already has the evolved role UI, coverage, and review history. Do not resurrect their old workflow/base branches or present them as separate current legal coverage. Keep Issue #1 and F V1 gate open.
