# A/I/M: Keyboard return from a finding

Baseline `c6ffa7acfaa66c9e2a5eabdb95d08079eafbe8e5`: Chromium reproduced lost focus when a filtered findings row was opened with Enter, followed by Tab and Enter on **Close detail**. The hash correctly returned to the filtered list, but its opener no longer had focus.

The finding continues to receive focus on entry, including on a shared deep link or browser Forward. The exact opener (Findings, Source Register, or a product/organization evidence link) is remembered for that browser history entry without changing its URL. On a matching return, an existing, visible opener takes focus. A direct link or missing opener falls back to the matching findings row, then the findings heading when no row is in view. Closing stays in the current topic/search/jurisdiction as before; browser Back instead restores the previous route. Back from a related finding into another open finding also restores the original in-article link; Forward into a different history entry with the same hash still focuses the article. Changing a filter is not a finding return and keeps focus on its control.

Scope is the standard finding article and unavailable-record selection. Specialist readers keep their existing focus handling. This is local Chromium keyboard and native hash-history coverage, not manual assistive-technology/browser-matrix or public Pages verification. Release contents, upstream inputs, pins, stage and deployment are unchanged.

```sh
npm run validate && npm test && npm run build
npx playwright test
```
