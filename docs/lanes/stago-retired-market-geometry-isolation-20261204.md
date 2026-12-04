# Keep retired Market map geometry out of Stago startup

The public Stago app no longer mounts the Market reader. Its specialized national geometry was still imported by the shared map component and therefore shipped in the unrelated startup bundle. Move that optional dependency to the retained research component that explicitly requests it. Stago's active country outlines, in-scope address points, filter and return behavior, and map provider are unchanged. The retained research map still receives the same exact alternate geometry. No source projection, runtime evidence, permission, profile, package allowlist, or release pin changes.

| Exact same-method comparison | Before | Candidate |
| --- | ---: | ---: |
| Main JavaScript, bytes | 2,657,208 | 2,362,963 |
| Main JavaScript, local gzip level 6, bytes | 742,974 | 638,192 |
| Deferred online map JavaScript, bytes | 1,084,779 | 1,084,765 |
| Public manifest assets | 6 | 6 |

Fresh local 320px and 1440px browser comparisons cover Overview, Products, Facilities map, Trade and retired Market. Scope, request counts and 177 rendered country-outline hashes, as applicable, match the baseline; the Lemgo address marker matches. Two Market-only geometry byte sequences occur in the original startup bundle and not in either candidate public bundle or either active outline input. The independently mounted dormant research reader still renders the same 237 paths on the same retained controls. Canonical release data and both CSS assets are byte-identical. These are payload and rendering measurements, not field speed or real user timing claims.

Independently reviewed private implementation `adfa1dc1a798ed5d6b4f7e00d1fb2164a6829fa5`: 19 distinct exact Chromium cases passed across the initial and isolated runner-control reruns, in addition to the byte/graph checks. Standard exact branch, integration and public-demo release verification remain separate. Do not add this optimization to the Facilities S1 release train.
