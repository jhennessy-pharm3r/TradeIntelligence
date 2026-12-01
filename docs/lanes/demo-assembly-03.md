# Demo assembly 03

Draft integration candidate on the G/I coverage UI #13, exact parent `0b93ad96114be92307d277db60f2877d891d9862`. Incorporates the independently reviewed F UI from #11 exact `218e81b61b2b9c414f5984ed02d3035d6f75a8a5`. The overlapping `src/main.tsx` render section was resolved to preserve both routes. The full F component, verified rule data, hashes/tests and CI step are otherwise unchanged from #11.

The evidence release is the byte-identical #13 dataset: 11 documented findings, 10 source references, separate France/Ireland gap coverage (240/240 scoped checks, 4,014 source lines, one exact identity in each corresponding FDA-reported country) and no new refusal or Shipment Details observations. The FDA role screen remains local, optional, and conditional to disclosed facts on the exact 2026-11-27 snapshot. It is not an assessment of Stago, a product, or a shipment.

Validate pinned replay, F files against the F source commit, Node tests, build, Chromium routes and live checks separately. No Pages branch movement, no main merge, no P0 or client-release completion. Next: independent #13/assembly review, exact-head CI, and a verified first live Pages deployment before advancing the demo channel.
