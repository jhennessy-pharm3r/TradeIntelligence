# H/I: Akers historical distribution announcement and filing context

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7333769387), branch `dot/akers-sec-distribution-evidence`. Source evidence only. No company, partner or shipment admitted and no app or deployment impact.

On March 26, 2018, Akers Biosciences, Inc. reported a three-year U.S. distribution arrangement naming **Diagnostica Stago, Inc.** as distributor. This is the [issuer's RNS 8393I text carried by a public news distributor](https://www.lse.co.uk/rns/distribution-agreement-with-diagnostica-stago-mntlkttzp2tcmvi.html?mobile_view=desktop), not a signed contract or evidence of when it took legal effect, ended or remained active. Akers' [Q1 10-Q](https://www.sec.gov/Archives/edgar/data/1321834/000149315218009983/form10-q.htm) uses **Diagnostica Stago, SA** in Part I Item 2, Distribution, and the shorter group label elsewhere. Preserve these as distinct as-printed strings: the announcement cannot resolve why they differ. The [Q2 10-Q](https://www.sec.gov/Archives/edgar/data/1321834/000149315218011834/form10-q.htm) reports combined sales across several distributors. No amount is allocated to Stago. Q2 Note 1 identifies the filer as a New Jersey corporation and states its consolidated reporting scope, but does not positively establish independence from Stago at the announcement date.

Three exact published HTML responses obtained on 2026-12-02 and pinned in the [receipt](../../lanes/h-i-akers-distribution/receipt.json). SEC index entries separately verify filing dates for [March-quarter](https://www.sec.gov/Archives/edgar/data/1321834/000149315218009983/0001493152-18-009983-index.htm) and [June-quarter](https://www.sec.gov/Archives/edgar/data/1321834/000149315218011834/0001493152-18-011834-index.htm) reports, distinct from quarter ends. One issuer-reported role observation, two supporting filing contexts, zero released partner records. Only attributed factual metadata; no original HTML, filing prose, marketing, filings attachments, contract terms beyond the reported term length, PII, financial amounts, product or test-method detail rehosted. A public filing location does not grant rights to republish corporate content.

Replay from a scratch directory, saving only the exact responses specified in the receipt under its file names. The announcement archive's page wrapper may change; changed bytes require fresh review. Do not add raw files to Git.

```sh
lane=lanes/h-i-akers-distribution
python -B "$lane/replay.py" "$ORIGINALS" | cmp - "$lane/receipt.json"
AKERS_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```

Next gate: no external outreach. Look for accessible contemporaneous signed transaction evidence and affirmative independent legal status as of the observation date. If unavailable, keep this historical claim separate from the external-partner list and preserve the specific unresolved name/relationship limits.
