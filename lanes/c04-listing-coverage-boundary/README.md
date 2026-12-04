# C04: nonoverlapping coverage of the reviewed FDA listing directory

This offline reconciliation is for the pinned ImportDemo directory and the
historical FDA weekly original vintage packaged November 30, 2026. It joins the
existing [directory](../../src/stago-listing-directory.runtime.json),
[exact parity receipt](../d-fda-listing-parity/receipt.json),
[ordinary filing proof receipt](../c04-ordinary-listing-proof-bridge/receipt.json)
and its [existing runtime bridge](../../src/stago-listing-directory-bridge.runtime.json)
by stable directory IDs. It verifies that each ordinary guard path uses the exact
already-reviewed locator, not inference from a title. No original archive was
requested, copied or scanned in this reconciliation.

| Disjoint upstream directory partition | Distinct directory keys | Raw original name occurrences | Distinct original listing/name/code/application occurrences | Upstream occurrences |
| --- | ---: | ---: | ---: | ---: |
| Existing ordinary filing proof in the runtime (23 listing relationships) | 34 | 34 | 34 | 34 |
| Exact literal parity only, outside this ordinary proof | 350 | 429 | 421 | 421 |
| Nonexact literal text holds (source sides remain separate) | 2 | 2 | 2 | 2 |
| Total | 386 | 465 | 457 | 457 |

All eight repeated raw original occurrences are confined to four parity-only
keys, with none assigned to the 34 ordinary-proof keys. The two original-only
keys on the other side of the text discrepancies remain held; they are not
matches to the two upstream-only keys, not extra directory rows, and are not
added to the 386 denominator. The 386 directory keys represent exact
FEI/literal filed name/code/reported application tuples in this
fixed population, not 386 distinct commercial products. The 350 parity-only
keys are checked for filing-text reproduction, not additional eligibility or
ordinary equipment scope. This cannot settle the two text holds, establish an
instrument, authorization, manufacturer activity, site, ownership or trade,
or extrapolate beyond the seven scoped exact FDA anchors in the parity replay.
The separate UDI register and Trade archive coverage use different denominators
and must not be added.

The [receipt](receipt.json) contains only counts and pin metadata. No product
labels, FDA-original rows, materials, technical fields or novel facts are
published. No application, canonical, upstream, workflow or deployment changes.

```sh
python -B lanes/c04-listing-coverage-boundary/reconcile.py | diff - lanes/c04-listing-coverage-boundary/receipt.json
python -B -m unittest discover -s lanes/c04-listing-coverage-boundary -v
```
