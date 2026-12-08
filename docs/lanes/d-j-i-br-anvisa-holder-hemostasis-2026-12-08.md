# Brazil: reconcile Stago Brasil’s hemostasis instrument registration rows

Reviewed December 8, 2026 UTC. This is a dated [Anvisa device register snapshot](https://dados.anvisa.gov.br/dados/TA_PRODUTO_SAUDE_SITE.csv), not a shipment, facility, current authorization, or complete portfolio inventory. The [field dictionary, pages 5–6](https://dados.anvisa.gov.br/dados/Documenta%C3%A7%C3%A3o_e_Dicion%C3%A1rio_de_Dados_Produto_para_Sa%C3%BAde_V1.0.pdf#page=5) distinguishes registration publication, source refresh, holder and legal manufacturer.

Two ordinary original CSV captures matched byte-for-byte: 27,975,388 bytes; SHA-256 `4e943f2e210bfdba9b49ba143898fc93219b6cfdbae3dd733e46862b319290ed`. Server Last-Modified was 2026-12-08 15:38:27 UTC. The snapshot's separate refresh field is `12/07/2026 19:00:01` in month/day/year form, timezone unstated. The nine-page dictionary re-matched the reviewed prior SHA-256 `89d44b62029f14efc2b30e3bf5fc28c3a25a83695a701ecb861975ef6fa62afc`.

## Coverage and scope

Of 117,213 physical data lines, 117,212 parsed against the exact 12-column contract; line 49820 was malformed and quarantined. It did not match the watched IDs or exact holder label. The exact holder field **STAGO BRASIL COMERCIO, IMPORTAÇÃO E EXPORTAÇÃO DE PRODUTOS DIAGNOSTICOS LTDA** appears on 83 permitted rows for 73 registration numbers, including 10 repeated numbers. Those are measured source rows and registration-number fields, not 83 unique devices. Only the exact technical label **Instrumento para hemostasia** was qualified for this supporting equipment view.

There are 11 such registrations under that holder. Six already appear in Product 360. For all six, the later snapshot preserves the exact visible identity, role and publication fields; it changes physical locators, so the older displayed locators remain attached to their original captures. The five previously unshown rows are added once, retaining the older separately reviewed VR Medical Compact Max family registration as its own row. The resulting supporting reader has 12 records, 11 with Stago Brasil as filed holder and one with VR Medical. The canonical release record count remains unchanged.

| ID | Commercial label as filed | Legal manufacturer as filed | Published | Latest CSV line |
| --- | --- | --- | --- | ---: |
| 81457600074 | STart Max® | DIAGNOSTICA STAGO S.A.S | 9 June 2025 | 17929 |
| 81457600075 | SthemO 201 | DIAGNOSTICA STAGO S.A.S | 1 December 2025 | 39420 |
| 81457600076 | SthemO 301 | DIAGNOSTICA STAGO S.A.S | 1 December 2025 | 39421 |
| 81457600003 | FAMILIA STA SATELLITE MAX | DIAGNOSTICA STAGO S.A.S. | 26 August 2019 | 46635 |
| 81457600058 | INSTRUMENTO DE AGREGAÇÃO PLAQUETÁRIA - THROMBO-AGGREGOMETER | SD INNOVATION SAS | 20 November 2023 | 105895 |

The rows all print France in the separate legal-manufacturer country field. Stago Brasil is the reported holder, including on the SD INNOVATION row; that does not make it the manufacturer, a verified importer of record, or a parent. The two SthemO model labels are distinct Brazilian records. The CSV does not supply a catalogue-number or UDI field, so it cannot resolve the conflicting model-to-catalogue mapping. The Brazilian IDs are not a cross-jurisdiction identity join.

The [receipt](../../lanes/d-j-br-anvisa-holder-equipment/receipt.json) is reproducible with `python -B lanes/d-j-br-anvisa-holder-equipment/replay.py <pinned-csv> <pinned-dictionary>`. Replay of each original yielded identical facts. Only factual listed fields, scoped counts and provenance are projected; raw sources, process/corporate numbers, validity, risk and exact regulator status are not redistributed. No dataset-specific licence version is asserted; [Anvisa’s public open-data policy](https://www.gov.br/anvisa/pt-br/acessoainformacao/dadosabertos/dadosabertos) covers the portal.
