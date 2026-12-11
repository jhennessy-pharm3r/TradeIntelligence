# ExpertCor Routine: exact North American model and separate global reference

The [2025 North American Stago catalogue, PDF p. 45](https://www.stago-us.com/sites/stago_us/files/2025-03/2025%20DSI%20Product%20Catalog%20-%20NA_PROM_24_0112.pdf#page=45) prints **ExpertCor Routine 01306**, labelled **Laboratory Use Only**. The [NLM device identifier record 00864608000226](https://accessgudid.nlm.nih.gov/devices/00864608000226), public version dated May 18, 2026, names the same product, prints **01306** as its version/model, and names **DSRV Inc** as labeler. Its catalogue field is blank. The catalogue corroborates the brand/model reference externally; it does not fill that source field.

The [2024 global Stago catalogue, PDF p. 59 (printed p. 57)](https://www.stago.com/sites/default/files/2024-06/Stago-catalogue-2024-English-version.pdf#page=59) prints **01494** for its same-named **Research Product**. This is a separate catalogue observation. Do not attach the North American device identifier to it from product-name similarity. Neither edition establishes current availability in any specific country or regulator authorization. The labeler role is not manufacturing or importation evidence.

Two direct reads each reproduced the three official originals on December 11, 2026 UTC. Catalogue rows were checked visually as well as in extracted layout text. No source PDF, image, formulation, current manufacture, regulatory or trade assertion is redistributed or inferred. This audit does not change the runtime, counts or exports.

Replay: `python -B lanes/d-i-dsrv-expertcor-udi-20261211/replay.py CAPTURE_DIR --expect lanes/d-i-dsrv-expertcor-udi-20261211/receipt.json`. Use the exact filenames `us-a.pdf`, `us-b.pdf`, `global-a.pdf`, `global-b.pdf`, `nlm-a.json`, and `nlm-b.json`.
