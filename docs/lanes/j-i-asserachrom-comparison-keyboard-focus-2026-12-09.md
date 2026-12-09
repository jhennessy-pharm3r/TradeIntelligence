# Keyboard navigation for the Asserachrom lot comparison

The incoming FDA facility link reached the correct comparison, but in the pre-release build focus fell to the document body and the next Tab went to an unrelated control. Browser Back focused the facility article rather than reopening the exact FDA event and comparison link. This was reproduced at 320 and 1,440 CSS pixels.

The two opt-in links (from the FDA facility and a country-scoped comparison) now focus the comparison heading. The first Tab reaches the first source link. Back restores the exact link and, for the FDA facility, opens only event 98163. Forward refocuses the comparison. Direct URLs and ordinary unmarked links keep their previous behavior. Modifier and new-tab activations are not intercepted.

No source evidence, URLs, market scopes, published counts, quantities or exports change. The tests use browser viewport sizes rather than physical devices or a screen reader.
