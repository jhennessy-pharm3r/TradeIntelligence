# Federal Stago Canada contract reader
Depends on the source-only CanadaBuys audit #716. Its exact receipt hash, plus hashes of two supplemental original-source projections, are checked before regenerating `runtime.json`. The supplemental download and replay script uses the official URLs and keeps source HTML out of the repository and bundle.

```sh
python capture-supplemental.py /path/to/captures --download --check
python project.py --check
```

The source audit found nine exact contract numbers and 31 contract/revision keys. The reader adds eight case cards covering 28 of those keys; search links to the existing ninth (the 2017 analyzer award) without repeating its amounts. Three version keys have two identical file witnesses. The reader groups versions under their base contract and does not sum the reported amounts. Published evidence counts and exports do not change.

Scope is Organization Canada or an explicit, exact contract route with no country; routes for other countries, workspaces, and a selected canonical record do not show it. The source-only receipt inputs and originals are not application assets. The current six-asset build profile remains unchanged.
