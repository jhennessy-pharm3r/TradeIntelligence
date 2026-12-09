# D-Di Plus cross-market focus and browser history

In the public build of the [lot comparison](g-j-ddi-plus-tw-europe-brazil-comparison-release-2026-12-09.md), keyboard activation navigated to the correct record but left focus on the document body. The next Tab went to an unrelated section. Browser Back returned the Taiwan URL but left focus on the body and the comparison disclosure closed. The issue was reproduced with the exact served assets at 320 and 1440 CSS pixels.

These two cross-market links now use the existing exact history-entry focus pattern to focus the destination record heading. On Back, the previous comparison opens and focus returns to the exact link the reader used; Forward focuses the destination again. The original browser URLs, local notices, country filters, source links, and evidence counts stay unchanged. The behavior applies only after ordinary activation of these two links. Direct URLs, unrelated route changes, and modifier-clicks retain normal behavior.

Desktop/mobile browser keyboard tests cover both directions, the next Tab, Back and Forward, and direct entry. These are automated viewport checks; they are not physical-device, screen-reader or participant acceptance.
