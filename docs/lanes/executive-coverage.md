# A/I: Executive evidence coverage

Branch `dot/executive-readiness`, based on `325f748c7b9463df16b9c9478b8acb83443da7f9` (already includes the indexed product inserts). The Executive brief previously showed metrics and sample evidence, but an executive had to open several sections to distinguish reported records from unknown totals. The new "What we found, and what’s still unknown" panel pairs the exact evidence in view with its limits and a reading link.

- **Organizations and products:** Count distinct validated finding rows in the current overview view, not distinct legal entities, sites, products, materials or markets. The scope is incomplete. The links carry the search and jurisdiction and clear any selected record.
- **FDA evidence:** Count only filtered FDA refusal lines. Separately label the release-wide archive coverage as unaffected by filters. No shipment volumes or refusal rates are measured in this release; a filtered zero is not evidence of absence.
- **Historical tariff reference:** Optional route with its separate edition/code inputs. Company filters do not apply to the reference, nor do the reference rows enter company metrics. The reference's back link returns to Trade with the exact company search and jurisdiction; browser Back returns directly to the originating page.
- **Evidence library:** Filtered source register remains available even with no matches. The panel does not change validation, browser routes, evidence or source data, package dependencies, the manual Pages pin or the live app.

## Replay and test

```sh
npm ci
npm run ingest:integrated
git diff --exit-code -- public/data/release.json scripts/integration-inputs.json
npm run validate && npm test && node scripts/check-fda-pin.mjs && node --test lanes/f/screen.test.mjs && npm run build
npx playwright test
```

The exact evidence release is still `integrated-2026-12-01-d16077fff5d9` (103 findings, 33 sources; public JSON SHA-256 `a4ab936f91fd823804dbda53def04f88d7bbd6227c2a0cd46a99ed04aa83085d`). No source or claim bytes changed. Three dedicated Chromium controls verify unfiltered runtime counts against the release, focused keyboard navigation with matched filters, separate historical lookup/Back, and a 320px no-results case without outbound requests. Desktop/mobile screenshots accompany the browser test report. Automated checks are not a measured human 60-second comprehension study. Independent review and any approved deployment verification are separate.
