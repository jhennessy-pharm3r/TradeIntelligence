# Atlas visual labels and Regulatory exposure link contrast

An automated WCAG-tagged axe-core scan of the December 9 public demo at 320px and 1440px identified two specific problems:

- Leaflet exposes decorative permanent geographic labels as tooltips with no accessible name because the inner text was already hidden. The context label container is now hidden from assistive technology too. The visible labels, address markers, interactive evidence tooltips and table are untouched.
- Two Regulatory exposure research links inherited a green text color over their dark-green action background. The scoped contrast change restores light text on these two actions, including hover and keyboard focus.

The focused Playwright test measures the rendered foreground/background contrast at a minimum ratio of 4.5:1, and verifies that decorative labels remain visible and are no longer exposed as unnamed tooltips. This is automated evidence only; manual assistive technology, real mobile hardware and user acceptance remain separate. No source, count, release-control or runtime network change.
