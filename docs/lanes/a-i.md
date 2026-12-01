# A/I: executive application and evidence foundation

Branch: `dot/a-i-foundation`. This is a pilot, not the complete A/I gates and not a deployment.

## Evidence and release
- Original source: [FDA K852848](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K852848), decision dated October 10, 1985. The batch is one official HTML document and one premarket decision. The original applicant is preserved; no manufacturing, material, or shipment claim follows.
- 1 downloaded source, 1 parsed claim, 0 rejected or deduplicated, 1 published in the bounded build. “Published” here means present in the candidate bundle, not deployed. Public collection timestamp and exact original HTML SHA-256 appear in `public/data/release.json`. The third-party content is linked, not redistributed. No upstream snapshot was needed for this pilot.
- `npm run ingest:pilot` rereads the official page. `RETRIEVED_AT=<receipt-timestamp> npm run ingest:pilot -- <saved-fda-html>` reproduces a release given the original bytes, which are not in this branch. The importer stops on absence of expected pilot tokens. A general structured parser and licensed or controlled evidence receipt storage are still needed.
- `npm ci && npm run validate && npm test && npm run build`. The local development entry point is `npm run dev`. Browser QA: `npx playwright install chromium`, then `npx playwright test` after build. The build manifest hashes the allowlisted public assets. No deploy workflow is enabled by this change.

## Interface and limits
The React/TypeScript app reads a versioned, pinned-at-build `public/data/release.json` with source records, display claims, coverage and ingestion counts. The claim/source graph is a publication projection, not a replacement for the canonical lane contract. Hash URLs preserve evidence jurisdiction, search and selected record when supported. Unknown coverage stays explicit. The app has a desktop/mobile shell, seven linked views and a source detail panel. A/I remain open: canonical entity/profile graph and lane adapters, full metric definitions and provenance, country/relationship cross-filtering, public document viewer, and independent desktop/mobile/accessibility review.
