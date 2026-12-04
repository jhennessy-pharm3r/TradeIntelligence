# C06 — keep focus when clearing an Atlas address

In offline Chromium on the served public demo (`f0ebcbc`), clearing the selected Lemgo address at 320px and 1440px dropped keyboard focus to the page body and the next Tab jumped back to the country selector. The same regression fails in the production build of `bbde470` at both widths. A keyboard or assistive activation now moves focus to the matching row’s existing Locate button before removing the clear control. The next Tab reaches that row’s Read evidence link; Back restores the selected address. Pointer activation does not redirect focus or scroll to the row.

No new evidence, data, map paths, rendering/provider logic or release settings. Tests check keyboard Enter and Space across the two viewports, pointer scope, the retained row, history, focus, no overflow and no automatic external requests. Manual assistive-technology acceptance is separate.

`npx playwright test tests/atlas-address-focus.spec.ts tests/atlas-map-first.spec.ts tests/geographic-workspace.spec.ts tests/atlas-resize-navigation.spec.ts tests/atlas-lemgo-local.spec.ts`
