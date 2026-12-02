# F/I source-only handoff: archived 21 CFR § 807.39

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7334136981). This lane adds original-source provenance for an already cited provision; it does not modify [the bounded F scenario](../../lanes/f/rules.json), promote a new rule into the app, verify a company's records or determine compliance.

## Dated observations

- **Official annual edition.** [GovInfo section XHTML](https://www.govinfo.gov/content/pkg/CFR-2025-title21-vol8/xhtml/CFR-2025-title21-vol8-sec807-39.html) labels Title 21, volume 8, revised as of **April 1, 2025**. [Section PDF](https://www.govinfo.gov/content/pkg/CFR-2025-title21-vol8/pdf/CFR-2025-title21-vol8-sec807-39.pdf#page=1) is one PDF page, printed page **94**; use only the right-column § 807.39 block. April 1 is the annual edition revision date, not a claimed adoption or effective date of this provision.
- **Editorial cross-check only.** Same section matched the ordinary unauthenticated eCFR Versioner XML at [2025-04-01](https://www.ecfr.gov/api/versioner/v1/full/2025-04-01/title-21.xml?section=807.39) and [2026-11-27](https://www.ecfr.gov/api/versioner/v1/full/2026-11-27/title-21.xml?section=807.39), the date already cited by the F scenario. The exact XML bodies are identical; both dated request URLs were independently downloaded and the body itself has no embedded date. Date-point HTML paths also responded directly, but are not pinned inputs. The [GovInfo CFR guide](https://www.govinfo.gov/help/cfr) distinguishes the annual edition from eCFR's editorial compilation. Matching sampled dates do not establish an uninterrupted effective interval or present law.
- **Bounded section meaning.** Device establishment registration or an assigned registration number does not itself establish FDA approval of the establishment or its products. The archived section calls a representation that creates an impression of official approval because of registration or possession of a registration number misleading and misbranding. It does not turn a registry hit, a number alone, or a missing advertisement into a determination.
- **Hypothetical controls only.** A stipulated approval impression expressly based on registration/number matches the representation type described in the provision. A stipulated absence of that representation, or a stipulated different basis, is not a match on those facts, not a compliance verdict. Unknown representation, registration/number alone, or unknown basis stays unknown. Tests do not assess actual representations, status, approval, a filer or marketing eligibility.

## Pinned originals and replay

| Original | Bytes | SHA-256 |
|---|---:|---|
| GovInfo XHTML, 2025 annual edition | 29,232 | `151d13075165ee98adb5f3606164a5d4e9c679f932b16d35b53b20fe3819775b` |
| GovInfo PDF, 2025 annual edition | 148,248 | `5b94df0bdee4609e579f35cdf7660e466bc5dc37a3515951905cd7ab456f1a00` |
| eCFR XML requested for 2025-04-01 | 663 | `e916e1eb5e277eaa39291d17897851d7bc85cf06e960fc66e599f060240583d9` |
| eCFR XML requested for 2026-11-27 | 663 | `e916e1eb5e277eaa39291d17897851d7bc85cf06e960fc66e599f060240583d9` |

Source preservation is restricted to attributed factual summaries, locators, digests and coverage. Do not commit any raw source, adjacent provisions, or website material. Zero company findings. No legal advice. Python 3 and Poppler `pdftotext` (verified 25.03.0), no Python packages needed. Use a scratch directory for original downloads; use ordinary response compression for the eCFR API (without it the endpoint returns HTTP 406). The eCFR digest is of the decoded original XML entity, not the transport wrapper.

```sh
set -eu
src=$(mktemp -d)
lane=lanes/f-i-cfr-807-39
gov=https://www.govinfo.gov/content/pkg/CFR-2025-title21-vol8
p=CFR-2025-title21-vol8-sec807-39
curl --compressed -fsSL --retry 2 --max-time 60 "$gov/xhtml/$p.html" -o "$src/govinfo-807-39.html"
curl --compressed -fsSL --retry 2 --max-time 60 "$gov/pdf/$p.pdf" -o "$src/govinfo-807-39.pdf"
for d in 2025-04-01 2026-11-27; do
  curl --compressed -fsSL --retry 2 --max-time 60 "https://www.ecfr.gov/api/versioner/v1/full/$d/title-21.xml?section=807.39" -o "$src/ecfr-$d-807-39.xml"
done
python -B "$lane/replay.py" "$src" --check "$lane/receipt.json"
CFR_807_39_ORIGINALS="$src" python -B -m unittest discover -s "$lane" -v
```

The replay checks source bytes, volume/annual date and single section, date-point citation/scope and exact section-text agreement including the printed PDF block. Receipt does not prove amendments or effective dates between snapshots, or evaluate other pathways. **Next:** independent exact-head original replay and review. For an actual dated legal applicability review, independently verify amendments and any necessary non-source facts, outside this receipt. No integration or deployment implied.
