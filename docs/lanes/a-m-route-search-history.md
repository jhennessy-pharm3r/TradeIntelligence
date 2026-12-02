# A/M: committed search stays in sync on native Back and Forward

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7335654585). No evidence, routes, query matching, data source, upload, workflow or deployment changes.

## Reproduction

The [exact #122 push Quality](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/46814764956) failed the existing 320px FDA 510(k) regression, even though its new letter tests passed. The failure artifact shows all navigation URLs and the supporting panel restored to `#/products?q=GIR&country=US` (three results), but the focused textbox still displayed `K132076` from the one-result entry. A route wait alone cannot fix that discrepancy. Native history and the existing exact URL/input assertions are retained.

## Search ownership

- The hash remains the committed query used for finding/results/exposure scopes. Unsubmitted text is a separate draft for that query. Changing only country, tab or selected record keeps the active draft as before; a different committed query drops it in the same state transition, restoring the destination query. An explicit same-query submission normalizes any draft whitespace without creating a new history entry.
- No passive effect mirrors a stale input value. The input is keyed to the committed query so a changed history query renders a fresh control initialized to the committed value, not the prior control with browser-preserved text. If the field owned focus before this change and the browser left focus on the document body, the new field restores focus before paint. It does not take focus from an opened finding or other control. The existing finding focus and route change handlers remain in use.

## Verification

The original regression remains untouched. Each of desktop and 320px has three independently loaded production paths, each cycling twice through `GIR` → `K132076` → native Back → Forward → Back. Every step requires the literal URL, textbox and evidence jurisdiction, expected decision records and keyboard focus. Two other production paths verify same-query dirty draft retention across country/tab/Back, disjoint committed query reset, matching-query submission, and exact K212183 detail/Back focus. Both viewport sets go offline after initial load and assert zero additional requests. Two unit tests cover draft transitions. No fixed delays, retries or weakened assertions.

Desktop validates the four produced asset hashes and attaches the build manifest. Exact hosted Quality checks validate the same pinned release and full browser suite. This is build QA, not staging, live deployment or human-comprehension verification.
