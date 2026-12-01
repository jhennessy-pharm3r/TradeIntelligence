# B/H follow-on: Türkiye corporate history and Saudi source observations

Branch `dot/bh-market-evidence`, based on consolidated candidate `dceb3b62d0cb5dc036b6fe27fe0a8259c6e15c44`. Separate from deployment and the earlier partner-scope correction. Issue #1 scope comment 7324743960; no merge or Pages change.

| Source | Exact physical locator | Admitted observations | Archived SHA-256 |
| --- | --- | ---: | --- |
| [Stago Türkiye](https://www.stago.com.tr/stago-hakkinda/stago-tuerkiye/) | Türkiye’de Stago, Albio/direct-operations paragraph | 2 | `a6e5e6a12e9daf91be2bc595eeafef659876d645a4350d66a72934550a480297` |
| [Stago Türkiye ethics annex](https://www.stago.com.tr/sites/stago_tr/files/media/fileadmin/_temp_/albio-is-kurallari-etigi.pdf#page=4) | PDF p. 4, Giriş; December 2017 on p. 1 | 1 | `1468f08bc7c35ae643e3cbe6d3898b3b48ab9c432c87e6105c57f50499f9fe65` |
| [SFDA WU2538](https://www.sfda.gov.sa/sites/default/files/2025-09/%28WU2538%29.pdf#page=3) | PDF p. 3 alert 11, SA-07-09-25-1038; published 2025-09-14 per p. 1 | 1 | `5120195c51d3991c28495dfb3d328173bea91766bee681f8902a030998265e79` |
| [SFDA WU2608](https://www.sfda.gov.sa/sites/default/files/2026-02/%28WU2608%29%20NCMDR.pdf#page=2) | PDF p. 2 alert 2, SA-09-02-26-1249; published 2026-02-15 per p. 1 | 1 | `c45c2be50d995ef47a3e3a6f5e94764c7418effb474d427a4f8b7532115abd7a` |

Four direct originals downloaded, four original hashes, five selected observations accepted and published, zero failed or duplicate selected rows. Not a coverage count for all notices or company history. Replay of archived originals passed 4/4. Fresh replay reproduced all three PDFs byte-for-byte. Stago HTML differed only in its generated Drupal DOM class token; a separate full normalized hash verifies all other bytes and the replay marks this explicitly. The in-app fingerprint uses the captured original hash, not the normalization hash. All materials are link-and-factual-summary only: no originals, pages, contact fields or copied contextual prose shipped.

**Türkiye:** older distribution with start/end and ownership not stated; 2016 company-reported direct operating transition at year precision; third, the December 2017 annex calls Albio Kimyevi Maddeler İthalat ve Ticaret A.Ş. a Turkish subsidiary. No legal rename, current entity crosswalk, share percentage or closing inferred. Registry IDs remain a separate unresolved join.

**Saudi Arabia:** two distinct dated regulator reports on the product *as named*, not a resolved SKU. Each reproduces the role label as one combined column and keeps the named entity distinct from the manufacturer. Date is report publication, not the date encoded in the notice ID or a mandate start. Neither record indicates a transfer, exclusive appointment, current registration, a customs importer, an observed shipment or verified external affiliation. Neither is admitted to Trading Partners. The group milestone and Saudi company accounts of MediServ are not resolved into a legal ownership finding; a registry/transaction-source check is a separate next step.

## Replay and integration

Run `python -B lanes/b-h-market/replay.py` for a fresh retrieval or add `--input-dir <directory>` to verify the four exact original files with the names listed in `observations.json`. Requires curl and pdftotext. The verifier reports each source result, succeeds only when all four conform, and will not update pins for drift. `python -B -m unittest discover -s lanes/b-h-market -v` tests HTML drift and exact table row/role handling. Offline projection uses `npm run ingest:integrated` with existing exact pins; no external calls in app or normal release build.

Schema 0.8 candidate `integrated-2026-12-01-5a316c8c48ee`: 40 findings / 22 sources / 10 original-byte captured source hashes. Prior findings remain unchanged. Projection SHA-256 `ed92c2a59b97e6531ecc153c88dcb24c1093c874159f76c9f914035f1a1780d7`, release `89809a2a76da9335ee1238432d8059a338b2da7974017ab9f0d1e8a806e29554`, build manifest `9e8ff8bb60417d6af66fb4fd05af119e1c7f679d3fed4286f5d9dfa52ffefdbf`. Local: release replay, 10 app/8 F/2 parser unit checks, 19 Chromium checks (including no outbound traffic and 320px), and production build passed. Independent review and exact CI follow.
