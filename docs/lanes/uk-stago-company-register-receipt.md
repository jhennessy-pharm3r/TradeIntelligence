# B/C/I: UK Companies House identity and incorporation records

[Master issue claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7333629386) · branch `dot/uk-stago-company-register-receipt` · base `15a9e23bfb4eb152495b6f24b78ae939f1492662`. Source-only; no runtime or deployment.

One selected UK registry identity, Companies House number `05335357`, DIAGNOSTICA STAGO UK LTD, private limited company. The overview records incorporation on 2005-01-18. The original public NEWINC filing index row and the certificate on physical PDF page 1 report the same date. The certificate prints `5335357`; the overview preserves `05335357`. The exact indexed filing link and the corporate name, type, date and one-leading-zero relationship corroborate this identity; the source strings are preserved rather than joined by a loose name or numerical match.

The overview lists SIC `71200` (Technical testing and analysis); the SIC is registry classification **as observed in the overview**, not a SIC finding for 2005 or a claim of operational activity, authorization, or current legal standing. No company relationships, ownership/PSC, physical sites/FEI, market or trade claim is inferred. Only officer-free, address-free and financials-free factual metadata are retained.

## Sources and coverage

Three exact public Companies House URLs in [receipt.json](../../lanes/b-c-i-uk-stago-register/receipt.json), each downloaded unchanged twice (six HTTP 200 responses): overview, one NEWINC index row on filing-history page 3, and its 17-page PDF. All three pairs matched exact SHA-256. An initial category query returned a paginated index; the displayed page-3 route was followed to the exact NEWINC row. Only the relevant company fields, index row and a corporate-only crop of the first certificate page were parsed. No other filing PDF pages were inspected or extracted, no originals, images or OCR text are included in the repo, and source observations are not counted as additional organizations or separate incorporation events. No target observations rejected, 0 application records published. The two repeated downloads per original are provenance, not extra evidence rows.

[Companies House copyright/re-use guidance, sections 2.1–3](https://www.gov.uk/government/publications/companies-house-accreditation-to-information-fair-traders-scheme/public-task-copyright-and-crown-copyright) distinguishes government-produced information from public-register material that may involve third-party rights. We credit Companies House for the selected facts only; no whole-document or layout licence, filing bundle redistribution, seal, third-party content or personal details are claimed.

## Replay

Use only the three exact public URLs in the receipt. Save the originals to a temporary untracked directory as `overview.html`, `history.html`, and `filing.pdf`; never commit these files. Python 3.10+, Poppler `pdftoppm`, and English Tesseract are required for the original replay. Any unreviewed byte digest, nonmatching row/locator, peer number/name, private-limited type, additional SIC row, or date mismatch fails closed. OCR runs on a bounded page-1 crop in memory and only tested nonpersonal corporate fields appear in the output.

    python -B lanes/b-c-i-uk-stago-register/replay.py "$RAW_DIR" | cmp - lanes/b-c-i-uk-stago-register/receipt.json
    UK_STAGO_ORIGINAL_DIR="$RAW_DIR" python -B -m unittest discover -s lanes/b-c-i-uk-stago-register -v

Both original sets passed six Python tests and byte-identical receipt comparison. Independent review next; no UI, canonical data, workflow, queue, Pages or upstream edit.
