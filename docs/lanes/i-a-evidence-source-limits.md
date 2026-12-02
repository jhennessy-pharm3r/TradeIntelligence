# I/A: evidence gaps are different from zero

[Master tracker claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7342179633). Reviewed main `b60e619d`.

The Executive brief already counts only admitted findings and linked sources and distinguishes zero matches from unmeasured activity. Trade already identifies unavailable national FDA archive groups and shows narrower country checks separately. Product role records and the Evidence Guide already distinguish an as-reported role from verified external affiliation. The missing part was a plain explanation of material held out for unverified reuse, visible next to the other coverage limits.

Expand **Why evidence may be missing** in **Evidence library → How to read the data**. It remains available with empty filters. The guide separates three questions: were national archive files retrieved; is dated external affiliation proven; and may the material be republished? Internal links to existing Trade and Partners views keep the search and jurisdiction. The guide does not add records or cite held materials; role findings that are already documented remain in the current view and are not newly classified as partners.

Run `npm run validate && npm test && npm run build`, then `npx playwright test tests/evidence-source-limits.spec.ts tests/evidence-glossary.spec.ts tests/executive-coverage.spec.ts`. Desktop and 320px cover keyboard, genuine offline mode, exact scope, Back and unchanged source/finding/export counts. No data, routes, runtime sources, exports, active candidate, STATUS, workflow or production deployment changes.
