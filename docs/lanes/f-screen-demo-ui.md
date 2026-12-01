# Optional FDA device role screen candidate

Branch `dot/f-screen-demo-ui` stacks on executive coverage PR #10 at `a304cb377bfbf9476cdf4c899e5a2837917cc373`. The five F source files in `lanes/f` are byte-for-byte from [PR #8 at dc90af3](https://github.com/jhennessy-pharm3r/TradeIntelligence/tree/dc90af3fda90a263f81aaf4d8402b1803224e369/lanes/f). See the [pinned F handoff](https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/dc90af3fda90a263f81aaf4d8402b1803224e369/docs/lanes/f.md) for source URLs, rule constraints, downloads and replay receipts.

Regulatory Exposure now offers a collapsed scenario tool separate from the public evidence ledger. It starts with all fields unknown and does not use product, jurisdiction or evidence filters to prefill an answer. Choose one declared role to see the required role facts. Jurisdiction, establishment country, date, ordinary human-use medical device status, commercial use, investigational/internal scope, role provenance, role overlap and exception review must all be entered. A later date is not a substitute for the verified November 27, 2026 point-in-time text. Unknown or conflicting answers produce no conditional checks. Changing any answer hides the previous result until rescreened; changing the role resets prior role-specific answers and attestations. Valid results show only conditional statements and their exact source citations.

No assessment of Stago, a product, approval, an actual shipment or compliance. No evidence rows are added; no inputs are sent to a service, persisted, or encoded in links. The runtime never fetches regulatory sources; outbound official links are optional.

Local testing: public release validation, five exact F byte comparisons, eight F unit checks, five app unit checks, production compile/build, and ten Chromium browser checks (three new desktop/mobile scenario checks). Exact commit verification and Actions are distinct from any publication. Run:

```sh
git fetch --no-tags origin dc90af3fda90a263f81aaf4d8402b1803224e369
npm ci
node scripts/check-fda-pin.mjs
node --test lanes/f/screen.test.mjs
npm run validate && npm test && npm run build
npx playwright install --with-deps chromium
npx playwright test
```

Next: independent exact-head review and CI. No Pages setup, source release mutation, merge or deployment was requested or performed.
