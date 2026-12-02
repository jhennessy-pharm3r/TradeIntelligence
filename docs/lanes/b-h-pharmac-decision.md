# B/H: New Zealand Pharmac consultation and listing decision (source only)

[Lane claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7348397103) · [Replay receipt](../../lanes/b-h-pharmac-decision/receipt.json). Pharmac | Te Pātaka Whaioranga expressly links its [24 September 2024 decision](https://www.pharmac.govt.nz/news-and-resources/consultations-and-decisions/decision-to-list-medical-devices-supplied-by-diagnostica-stago-pty-limited) to its [13 June 2024 consultation](https://www.pharmac.govt.nz/news-and-resources/consultations-and-decisions/proposal-to-list-medical-devices-supplied-by-diagnostica-stago-pty-ltd). This is **one** process with two distinct administrative publication stages, not two agreements. Preserve each notice's exact entity label and dates: the proposal uses **Diagnostica Stago Pty Ltd**; the decision uses **Diagnostica Stago Pty Limited**. The issuer's explicit proposal link bridges the two documents only, not an ACN/ABN or registry identity.

| Source stage (labelled page date) | Other dates and scope |
|---|---|
| Consultation, 2024-06-13 | 2024-07-25 consultation close; 2024-10-01 proposed listing date; 2024-06-12 footer. Proposed nonexclusive national listing agreement. |
| Announced decision, 2024-09-24 | 2024-10-01 listing date as announced, Part III of Section H of the Pharmaceutical Schedule; 2024-09-13 footer. The announced national listing amendment is not exclusive. No contract signature/effective interval is inferred. |

The last-updated footers are printed page metadata and both predate the labelled page dates. Neither footer is used as the proposal, announcement, statutory, signed-agreement or listing date. The historical public supplier role does not establish current contract status, product authorization or identities, an affiliated or independent trading partner, quantities, buyers, deliveries or shipments. Proposal counts, product fields, prices, annexes and contact fields are excluded. This check did not obtain the separate December 2026 workbook.

## Original-source verification and rights

Two independent ordinary HTTPS GETs per source returned pairwise identical HTTP 200 originals on 2026-12-02 UTC: proposal HTML 655,854 bytes; decision HTML 652,277 bytes; [issuer copyright policy](https://www.pharmac.govt.nz/about-this-site/copyright) HTML 650,267 bytes. The [receipt](../../lanes/b-h-pharmac-decision/receipt.json) pins both jurisdictional notices and the licensor notice, with complete original URLs, byte lengths and digests. The issuer licences its own content under CC BY 4.0 International with attribution and excludes identified third-party materials, logos and photographs; this receipt paraphrases only limited agency-authored facts and normalizes date format. Attribution: **Pharmac | Te Pātaka Whaioranga**, New Zealand.

## Australian issuer and identifier hold

The Australian issuer's first-party annual-statement PDF is an indexed lead only. [Its host's reuse terms](https://www.stago.com.au/additional-topics/footer/disclaimer/) restrict use of site documents to a single personal/noncommercial copy and prohibit website/networked use. No original was downloaded for this lane and no ACN/ABN, group or New Zealand branch observation is admitted from that PDF. Separate official bulk-data catalogue pages for the [ABN Bulk Extract](https://data.gov.au/data/dataset/abn-bulk-extract) and [ASIC Company Dataset](https://data.gov.au/data/dataset/asic-companies) each returned HTTP 403 in this environment; no original extracts or licence conditions verified. The independent [buy.nsw notice](https://buy.nsw.gov.au/notices/D9D8BB5D-B632-0C5A-AA98CB41E5BC61F0) also returned HTTP 403; no official contract/publication identity original admitted. No denied ABN lookup retry, third-party substitute, alternate threshold or rights inference. This doesn't establish absence of an Australian company record or New Zealand branch, or any site or group ownership status.

## Replay

Download the three public Pharmac URLs in the receipt (one set named `proposal.html`, `pharmac.html`, and `pharmac-cc.html`) to a local folder outside the repository. The verifier requires the reviewed originals; changed source pages fail closed and require a fresh review. Both exact captured sets replayed three originals, two notices and one process. No file originals are committed or republished.

```sh
python -B lanes/b-h-pharmac-decision/replay.py /path/to/originals
python -B -m unittest discover -s lanes/b-h-pharmac-decision -v
```

No runtime, source/executive counts, exports, upstream or Pages change.
