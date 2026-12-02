# F/H/I/J — EOF and INVIMA supporting notice reader

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7331835136) · branch `dot/eof-invima-lot-notices-reader` · base `bd028ba7ecf897713f383f2d5ccd9e1aed78007f`.

## Use the reader

Open **Regulatory exposure → Public regulatory notices**. The three local links (All reviewed notices, Greece, Colombia) keep the typed search and set the existing **Evidence jurisdiction** filter; they do not create canonical jurisdiction rows. Use the search field above for a notice number, exact lot, printed label, date, issuer or named organization. It matches case-insensitive literal substrings of those fields. A query and selected jurisdiction must both match. For example:

- `#/regulation?q=272955` shows two independent source rows and the shared printed lot.
- `#/regulation?q=272955&country=GR` shows only Greek EOF recall decision 89087.
- `#/regulation?q=00597&country=CO` shows only Colombian INVIMA health alert 254-2026.

The empty state is scoped to the two reviewed notices. There is no standalone canonical record URL or synthetic source ID. Browser Back restores search and jurisdiction. The reader does not show under a different topic, an unrelated jurisdiction, or a canonical finding detail. It does not affect the FDA scenario, Trading Partners, Evidence Library, downloads or published counts.

## Data and limits

The [independently reviewed #80 receipt](f-h-i-j-eof-invima-lot-notices.md) is authoritative. The 1,981-byte [browser allowlist](../../lanes/f-h-i-j-eof-invima-reader/runtime.json), SHA-256 `0cd0624a5aa8038e221f1163bbfe69d685c39c36fd89b8cfb56fbd7318e7423c`, admits exactly two distinct action records out of the two already approved, no duplicates, four official source URLs and the checked capture hashes, with no additional source collection. The JSON has no Greek REF field. The Greek decision and public posting dates are distinct; the Colombian PDF issue and web publication dates are separately displayed even though they agree. Show Greece's reported distributor and Colombia's named importers only as attributed by each regulator. The latter's not-marketed statement is attributed, not independent evidence of market absence. The display's cross-issuer comparison is only the literal lot string when both records are in view; no shared REF, variant, combined event, present status, partner or actual movement is asserted.

Originals are optional audit links, not rendered or fetched in the application. The INVIMA web hash describes the selected saved capture only; alternate HTML render checks and raw originals remain outside the bundle. No clinical, method, composition, direction, contact, or commercial terms are projected. Canonical release data remains `integrated-2026-12-01-d16077fff5d9`, 103 findings / 33 sources, with data SHA-256 `a4ab936f91fd823804dbda53def04f88d7bbd6227c2a0cd46a99ed04aa83085d`.

## Verification and integration

```sh
node --test tests/eof-invima-lot-notices-reader.test.mjs
npm test && npm run validate && npm run build
npx playwright test tests/eof-invima-lot-notices-reader.spec.ts
```

The exact allowlist is compared across all values and keys with the landed receipt. Production checks exercise 320px with the audit sections open, keyboard scope and focus, search/jurisdiction combinations, Back after blocking requests, local-only bundle/asset access, negative bundle fields and routes, and unchanged evidence downloads. The 320px panel is attached to the browser test result. Source capture refresh is a separate #80 process, not an application request.

Next: independent UI/bundle review and exact Quality run, followed by merge through the lead. No stage, deployment, release pin or upstream modification.
