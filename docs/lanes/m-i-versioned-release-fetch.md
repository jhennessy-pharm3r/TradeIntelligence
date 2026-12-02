# M/I: Version release JSON requests by package content

[Issue #1 scope claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7344142714) · `dot/release-content-version-query`.

A fresh Pages application shell encountered an older cached response at the unversioned stable JSON path and correctly refused to render the mismatched data. Vite now hashes the exact `public/data/release.json` bytes when it builds or starts the development server. The shell requests `data/release.json?v=<sha256>` relative to its existing base URL. Rebuild or restart the dev server after replacing the release bytes. A retry uses the same exact version; there is no bare-path fallback. The existing response and schema checks remain in force.

The JSON pathname and bytes, four-asset manifest shape, deployment verification and settings are unchanged. The query identifies the expected package bytes for browser/cache lookup; it does not change the schema validator or act as a browser integrity/security claim.

`npm run validate && npm test && npm run build`, followed by `npx playwright test tests/release-content-version.spec.ts`, exercises actual production files served at root and a Pages-style subpath. An intentionally stale bare response must not be used; the in-app error/retry path must request only the exact version. The intentionally malformed release test still intercepts the versioned URL and verifies fail-closed behavior. This is a local fix and QA receipt, not a claimed public redeployment.
