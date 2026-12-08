# D/J — Four exact Tcoag equipment rows in Anvisa

Source-only extension to the [prior Anvisa equipment receipt](d-j-br-anvisa-equipment-receipt.md), using a newer, separately identified snapshot. It adds four source records to review, zero runtime findings, model links, count or export changes, and no new deployment. The prior three device cases keep their own source snapshot and physical locators.

These are four short factual projections from Anvisa’s publicly designated open-data resource. The [official dataset description](https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2020/banco-de-dados-traz-informacoes-de-produtos-para-saude), [publisher's open-data policy](https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2023/confira-o-novo-plano-de-dados-abertos-da-anvisa) and [exact official CSV](https://dados.anvisa.gov.br/dados/TA_PRODUTO_SAUDE_SITE.csv) support this narrow, attributed factual use, as in the prior reviewed receipt. Exact licence label/version is not asserted. No CSV, dictionary, Gazette content or underlying corporate identifier, licence validity/expiry field, process number, address, person, materials, or procedures are redistributed.

The [machine receipt](../../lanes/d-j-br-anvisa-tcoag-equipment/receipt.json) pins Anvisa's original 27,913,532-byte CSV and 596,704-byte [field dictionary](https://dados.anvisa.gov.br/dados/Documenta%C3%A7%C3%A3o_e_Dicion%C3%A1rio_de_Dados_Produto_para_Sa%C3%BAde_V1.0.pdf). CSV retrieval was December 8 UTC; server Last-Modified was December 7 18:02:18 UTC. The CSV source refresh field is December 6 19:00:01, timezone unstated. Retrieval, server modification, source refresh and each registration's day-first publication date are different dates, none used as a current authorization or legal effective date. Of 116,955 physical data lines, 116,954 strictly parsed under the same rules as the earlier receipt. One malformed line (49563) did not contain the target numbers and was quarantined without repair. No direct Gazette PDF verification is asserted for this receipt; the four exact matches are assessed against one pinned CSV, not merged with a second source.

| Anvisa registration as filed | Commercial label | Date of publication in the CSV | File line including header |
|---|---|---|---|
| 81457600004 | DESTINY PLUS | 23/09/2019 | 67451 |
| 81457600005 | KC4 DELTA | 23/09/2019 | 67452 |
| 81457600006 | KC1 Delta | 30/09/2019 | 67453 |
| 81457600059 | INSTRUMENTO DE HEMOSTASIA - DT 100 | 15/01/2024 | 114096 |

All four name Stago Brasil in the holder field. The manufacturer strings for these four are TCOAG IRELAND LIMITED or TCOAG IRELAND LTD, with the manufacturer-country field IRLANDA. These are role labels as filed in a Brazilian evidence source, not proof of a specific manufacturing site, regulatory status today, import route, shipment, contractual relationship, or an exact cross-market identity. The file is validity-limited and cannot support a zero or a current-status claim for absent equipment. These four are not a count of the Stago/Tcoag equipment portfolio.

To replay, download the exact matching originals externally (not included in this repository), then run:
```sh
python lanes/d-j-br-anvisa-tcoag-equipment/replay.py /path/to/TA_PRODUTO_SAUDE_SITE.csv /path/to/dictionary.pdf
python -B -m unittest discover -s lanes/d-j-br-anvisa-tcoag-equipment -v
```
A new download may be a newer source version; the replay will reject drift rather than overwrite a historical observation. Exact checks on the regulator source and integration are separate future product-reader gates.
