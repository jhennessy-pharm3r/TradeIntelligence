# D/I source-only handoff: FDA De Novo DEN180017

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7334254870). One historical FDA De Novo decision detail, separately verified from the 510(k) archive work in #107. No app claim, shared project data or coverage count changes.

## Exact historical receipt

The [original FDA De Novo decision detail](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/denovo.cfm?id=DEN180017), under the De Novo classification heading, shows:

| Field | Historical source value |
| --- | --- |
| De Novo Number | DEN180017 |
| Requester, exact organization cell | hemosonics, llc |
| Device Name | Quantra Hemostasis Analyzer, QPlus Cartridge |
| Decision Date | March 12, 2019 |
| Decision | granted (DENG) |
| Classification Product Code | QFR |

The FDA field is **Requester**, not a separate commercial or manufacturer role. Decision Date above is normalized from the literal 03/12/2019; retrieval happened on December 2, 2026 and is not the decision date. The printed outcome is historical, not a statement of current approval, marketing, operations or compliance. No FDA review, classification-order, clinical or technical attachments were followed or included. The product name/code are decision record fields only at this evidence grain; no material, component, exact REF/DI or crosswalk follows.

The [read-only discovery file](https://github.com/jhennessy-pharm3r/ImportDemo/blob/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf/data/stago/published/510k.json) at `/records/11/record` stores DEN180017 in a field named `k_number`. It is one DEN-pattern key and 34 K-pattern keys among 35 inventory rows, not 35 independently verified 510(k) decisions. The FDA original and legacy row agree exactly on key, device label, historical decision date and product code. The legacy organization label `Hemosonics, LLC` and FDA Requester label `hemosonics, llc` differ in case only; both are retained as printed, not resolved as a legal identity, role, ownership or affiliation. Pathway and decision outcome are not established by the discovery file; they are read from the exact FDA detail. If a later capture differs substantively, fail closed and preserve reviewed conflict rather than creating a match. No site, partner, trade or shipment fact.

## Reproducibility

The source records are openly accessible without login or API key. Only attributed administrative facts, locators and hashes are kept. No webpage, original assets, address or contact copied to the repository. The FDA detail endpoint is a mutable rendered page, so this receipt identifies checked bytes, not controlled future content. No alternate first-party bulk format is needed for this one explicitly identified record; no independent coverage claim about all De Novo or all 34 K-pattern keys. Python with `lxml==6.1.1` suffices.

| Source | Bytes | SHA-256 |
| --- | ---: | --- |
| FDA official HTML | 38,875 | `4f88cc5a43b316bc6c3630badfd5e5f9da71b1a5b1f6bc30e186e387844313ae` |
| ImportDemo pinned discovery JSON, never used as FDA authority | 11,758 | `16c8c581176c83303d4f134db76fd9f0d2777443d23a33fec09ad11938fa0e85` |

```sh
set -eu
src=$(mktemp -d)
lane=lanes/d-i-fda-den180017
curl -fsSL --retry 2 --max-time 60 'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/denovo.cfm?id=DEN180017' -o "$src/fda-den180017.html"
curl -fsSL --retry 2 --max-time 60 'https://raw.githubusercontent.com/jhennessy-pharm3r/ImportDemo/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf/data/stago/published/510k.json' -o "$src/importdemo-510k.json"
python -B "$lane/replay.py" "$src" --check "$lane/receipt.json"
DEN180017_ORIGINALS="$src" python -B -m unittest discover -s "$lane" -v
```

**Next:** independent source replay review; consider a separately approved De Novo display grain if needed. Do not use a 510(k) schema or an existing K/REF/DI to publish it by inference. One original FDA observation verified; zero runtime rows admitted.
