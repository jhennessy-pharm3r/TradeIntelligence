# J/I source-only handoff: how MHRA guidance describes its public device register

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7334831593). This adds one bounded statement for interpreting a public registry, not a regulatory rule, new company/device evidence or runtime feature.

The [MHRA guidance on GOV.UK](https://www.gov.uk/guidance/register-medical-devices-to-place-on-the-market) displays **Published 31 December 2020** and **Last updated 11 November 2026**. In the introduction it distinguishes device registration from recognition by the MHRA in the form of accreditation, certification, approval, or endorsement. Its [Public register of manufacturers section](https://www.gov.uk/guidance/register-medical-devices-to-place-on-the-market#public-register-of-manufacturers) identifies the Public Access Registration Database (PARD) as the public listing of registration information. Read a listing as registration information, not proof of any of those four agency determinations. This is one publication from one authority, not a PARD manufacturer result or independent approval validation.

The published date and visible guidance update date are distinct from retrieval (December 2, 2026), any listing date, and any statutory/effective date. The API also contains a separate internal `updated_at` field; it is not the public revision used here. Do not infer current law, enforceability, current status, a licence/permission to market, conformity certificate validity, individual compliance or shipment from this receipt. No company, manufacturer, product, account, or eligibility was searched or assessed, and no procedures, terms of marketing, contact or third-party nomenclature are reproduced.

## Original validation and reuse

- Open [GOV.UK Content API](https://www.gov.uk/api/content/guidance/register-medical-devices-to-place-on-the-market) JSON: `78,642` bytes, SHA-256 `b8ab35efb0405b819b1f41e15b6cc7b85e3f818afa353781be13e7251bd0e5e9`. Independent fresh captures matched. Locator: `details.body`, introductory disclaimer before “Registration for the Great Britain Market,” and “Public register of manufacturers.” Repeated disclaimer text on the same page is not a second observation.
- Actual public HTML title, MHRA publisher, visible dates, bounded text digests and PARD link agree. Full HTML contains variable CSRF/CSP and generated UI attributes; the replay checks selected facts against both formats, not a fixed HTML-wrapper hash. The PARD landing returned an undated JavaScript shell in the direct HTTP check. It is not a pinned original or second dated evidence, nor was the search used.
- Attributed guidance facts only, under the webpage's [Open Government Licence v3 notice](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) and [GOV.UK terms](https://www.gov.uk/help/terms-conditions). Attribution: **Medicines and Healthcare products Regulatory Agency / GOV.UK**. No reuse rights are asserted for PARD records, logos, third-party nomenclature or any original raw documents.

Python with `lxml==6.1.1`; original bytes are temporary working inputs only.

```sh
set -eu
src=$(mktemp -d)
lane=lanes/j-i-uk-mhra-pard
path=/guidance/register-medical-devices-to-place-on-the-market
curl -fsSL --retry 2 --max-time 60 "https://www.gov.uk/api/content$path" -o "$src/govuk-content.json"
curl -fsSL --retry 2 --max-time 60 "https://www.gov.uk$path" -o "$src/govuk-guidance.html"
python -B "$lane/replay.py" "$src" --check "$lane/receipt.json"
MHRA_PARD_ORIGINALS="$src" python -B -m unittest discover -s "$lane" -v
```

Source-only non-reproduction/availability limits: this is a mutable public document. Changed API bytes require a new reviewed capture even if some wording persists. **Next:** independent exact-source replay and review. Any later reader should remain a dated UK reference separate from operational assessments, with no individual records, advice, unsupported dates, approval or authorization inference.
