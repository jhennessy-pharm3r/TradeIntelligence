# I: Download the public evidence in view

The Evidence Library now offers a CSV or JSON metadata export for the actual finding list after the current submitted search and evidence-jurisdiction filters. It uses the same validated, pinned release and list order as the in-app ledger (no new sources or network requests). A selected detail does not change the list scope. With zero results both buttons are disabled and no file is generated. The local hash deep link identifies the finding and documented jurisdiction without embedding the user's search text.

## Export contract

Filename: `pharm3r-evidence-<release-id>.csv` or `.json`. JSON schema version `1`: `release_id`, `row_count`, and `rows`. The allowlist in both formats is:

- Release ID, canonical claim ID, topic and reported grain.
- Documented evidence jurisdiction, date, precision, and date basis (`record-date` or `corporate-documented-date`). The explicit typed corporate date is used when the generic date field is null. Unknown is blank in CSV or null in JSON; year/month precision is not expanded to a full date. A documented date is not automatically a closing, role-effective, operational or publication date.
- Original source locator, ID, publisher, access method, original public HTTPS link, and local Evidence Library hash route. Paste the hash after the app URL to open context; downloaded files do not embed a deployment hostname.

CSV uses UTF-8 BOM and CRLF, quotes all cells and doubles embedded quotes. It prefixes potentially formula-like leading text or leading tab/line breaks with an apostrophe. This is an export guard, not a guarantee about re-saving CSV in every spreadsheet application. JSON retains literal metadata.

No source documents or prose, scenario inputs/results, raw records, personal/contact fields, acquisition metadata, tariff contents, trade coverage totals, separate readers, third-party feeds, or source-network requests are added. No global finding count, release pin, workflow, upstream or Pages changes. For pinned release `integrated-2026-12-01-d16077fff5d9`, all 103 existing findings are eligible unfiltered; `q=00801&country=VN` returns four. This is a findings metadata export, not an exhaustive dataset or a company exposure statement.

```sh
npm run validate && npm test && npm run build
npx playwright test tests/evidence-export.spec.ts
```

The production download regression opens both named files and inspects contents, with a 320px viewport, keyboard access, blocked outbound requests, no-result guard, Back and exact drillback. No deployment; independent review required.
