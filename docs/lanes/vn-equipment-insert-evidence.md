# E/I: indexed Vietnamese equipment-insert evidence

Base `0bf91f2a4e65518938aabd1eef770a183471157f`. Scope is exactly three already-admitted manufacturer catalogue references and three English pages from the same Vietnam Ministry of Health medical device portal packet, file 36680061. Direct ordinary GET was attempted twice; two HTTP 503 responses, 98 non-PDF bytes each, were observed from this environment. Independent official indexed page text was available. The release uses `official-index`, with null original-file hash, and no PDF, images, contact fields, use instructions or source prose is reproduced.

| Exact REF | English indexed page | Bounded source-backed observation | Date scope |
| --- | ---: | --- | --- |
| 39430 | [6](https://vimda.moh.gov.vn/documents/10182/36549104/upload_00035957_1667459934140.pdf?fileId=36680061&version=1.0#page=6) | Plastic cuvette with steel ball; six rolls per box, 220 cuvettes per roll | Displayed signature date 2022-11-02, not cryptographically verified and not a verified issue/revision date |
| 00797 | [8](https://vimda.moh.gov.vn/documents/10182/36549104/upload_00035957_1667459934140.pdf?fileId=36680061&version=1.0#page=8) | Single-use plastic cylinder; 100 pieces per box | English page signature date unverified |
| 00801 | [10](https://vimda.moh.gov.vn/documents/10182/36549104/upload_00035957_1667459934140.pdf?fileId=36680061&version=1.0#page=10) | Single-use plastic cylinder; 100 pieces per box | English page signature date unverified |

The source establishes only named hardware component and pack facts. Vietnam designates the filing portal, not identity of a producer, place of manufacture, market sale, raw material grade/resin, source or supplier, consent, regulatory approval, UDI, or a shipment. No inference of a present product revision from the copyright year. Independently indexed declaration 531774/dossier 609802 is a separate administrative record and was not admitted, nor were any legal, manufacturing or trading roles. No change to catalogue, SDS, or individual FDA decisions.

## Use and replay

Products & materials → exact REF → indexed insert. The app renders the reviewed facts and access limit offline, alongside scoped catalogue references but without a UDI, role or administrative record join. The per-page original link is optional and may be unavailable. The structured projection is strictly matched by the app validator and regenerated offline from reviewed facts. To independently verify, compare the exact REF on the cited indexed English page and its component/pack fields; if the full official document later becomes public, review original bytes separately before upgrading access. Do not reuse an HTTP error body as source evidence.

```sh
python -B lanes/e-vn-inserts/replay.py <local receipt directory with origin-1/2.headers and origin-1/2.bin>
python -B -m unittest discover -s lanes/e-vn-inserts -v
npm run ingest:integrated && npm run validate && npm test && node --test lanes/f/screen.test.mjs && npm run build
npx playwright test
```

Schema 0.10 release `integrated-2026-12-01-d16077fff5d9`; three exact indexed observations, one indexed public source, zero original bytes added; 103 findings, 33 sources, 20 original-byte receipts total. Preserved all 100 prior evidence rows and 32 sources, and the exact prior pins and trade coverage. Release data SHA `a4ab936f91fd823804dbda53def04f88d7bbd6227c2a0cd46a99ed04aa83085d`; build manifest `c35b435de23a173b61bcdbf587aa01826411a0eb15f93b203be42bb88615ec60`. No upstream, workflow, pins or deployment changes.
