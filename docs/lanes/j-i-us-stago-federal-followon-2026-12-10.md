# Parker laboratory order and VA agreement/order: three federal records

Checked December 10, 2026. All three exact award IDs list Diagnostica Stago, Inc., UEI ND7MY2A4ZUE9. These are a bounded supplement to the seven earlier federal award records, not an exhaustive search. The Organization evidence reader separates the three records from the main procurement chronology, canonical Evidence and downloads.

| Actual source record | What it supports | What it does not establish |
| --- | --- | --- |
| [Indian Health Service order 75H71226F80039](https://www.usaspending.gov/award/CONT_AWD_75H71226F80039_7527_36F79718D0351_3600/) | The filed scope names Parker Indian Health Center Laboratory. The August 19 original action committed USD 20,885.16; November 17 modification P00001 adds USD 0. Performance begins August 7, as separately filed. | The model, installation, outlay, import and any join to a separate special notice are not verified. |
| [VA agreement 36C25726A0032](https://www.usaspending.gov/award/CONT_IDV_36C25726A0032_3600/) and [SAM award notice 36C25726Q0558](https://sam.gov/workspace/contract/opp/46cf99766ee94a9aa39afbdd27fe81d8/view) | Same exact agreement, awardee UEI and July 14 award date. USAspending reports base/all options USD 215,000; SAM reports USD 141,708.60. Direct obligation on the USAspending agreement is USD 0. | The source values disagree. Neither figure is a payment or the funded call amount; do not sum or reconcile them by supposition. |
| [VA call 36C25726N0423](https://www.usaspending.gov/award/CONT_AWD_36C25726N0423_3600_36C25726A0032_3600/) | Exact parent 36C25726A0032. The single July 14 action commits USD 28,341.72 on the call, separate from the parent. | This audit shows one exact child, not that no others exist. The filed Parsippany performance city matches the recipient city; it does not verify a clinical site. |

## Replay

Retain only original fingerprints and selected public facts in this repository, not raw source payloads. For each prefix below, capture USAspending GET `https://api.usaspending.gov/api/v2/awards/{generated ID}/` as `{prefix}.json`, and the complete first transaction POST to `https://api.usaspending.gov/api/v2/transactions/` as `{prefix}.tx.json` (body: award_id set to the generated ID, limit 25, page 1, sort action_date, order asc). Capture the [SAM.gov original structured opportunity](https://sam.gov/api/prod/opps/v2/opportunities/46cf99766ee94a9aa39afbdd27fe81d8) as `sam-va.json`. The publisher's field locator is `data2.award`; the notice reference is `data2.solicitationNumber`.

- parker: `CONT_AWD_75H71226F80039_7527_36F79718D0351_3600`
- va-bpa: `CONT_IDV_36C25726A0032_3600`
- va-call: `CONT_AWD_36C25726N0423_3600_36C25726A0032_3600`

Run `python lanes/j-i-us-stago-federal-followon/replay.py CAPTURE_DIRECTORY` against the December 10 pinned captures. It checks exact API record identities, the separate parent and call, original SHA-256 and byte lengths, first-page completeness, individual transaction/obligation reconciliations, both amounts and a byte-identical runtime projection. The source is mutable: a later retrieval with changed bytes is a new version, not the pinned snapshot.
