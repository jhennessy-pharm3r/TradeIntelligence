# Muñiz Hospital: reagent awards that name Tcoag equipment loans

Four distinct Buenos Aires procurement decisions for Hospital de Infecciosas Francisco Javier Muñiz name Médica Tec as the winning reagent supplier and cite a separate loan decision. The supplier is not identified as an importer of record. Each award price is for reagents, not for the analyzer.

| Award act and gazette | Tender | Awarded reagent lines | Reagent award (ARS) | Models named in the loan recital |
|---|---|---:|---:|---|
| [147/HIFJM/20, July 2020, pp. 105–107](https://documentosboletinoficial.buenosaires.gob.ar/publico/20200713.pdf#page=106) | 423-0602-LPU20 | 18 | 10,320,177.60 | Destiny Max and KC4 Delta |
| [218/HIFJM/21, November 2021, original pp. 1–3](https://documentosboletinoficial.buenosaires.gob.ar/publico/ck_PE-DIS-MSGC-MSGC-HIFJM-218-21-6264.pdf#page=2) | 423-1153-LPU21 | 19 | 17,298,680.00 | Destiny Max and KC4 Delta |
| [247/HIFJM/23, December 2023; published January 2024, pp. 250–252](https://documentosboletinoficial.buenosaires.gob.ar/publico/20240103.pdf#page=251) | 423-1966-LPU23 | 11 | 94,192,260.00 | Destiny Max |
| [50/HIFJM/25, March 2025, pp. 391–394](https://documentosboletinoficial.buenosaires.gob.ar/publico/20250327.pdf#page=392) | 423-0014-LPU25 | 17 | 203,525,348.00 | Destiny Max |

The loan recitals name Tcoag Deutschland and cite PM-118-59. This is a document reference, not a checked current ANMAT registration, manufacturing-site finding, delivery, shipment, currency-adjusted total or equipment purchase. No serial was found in the checked passages. The repeated model names in different proceedings do not establish whether the units were the same, how many distinct units were loaned over time, or whether the loans were continuous.

The [2025 award summary on pp. 672–673](https://documentosboletinoficial.buenosaires.gob.ar/publico/20250327.pdf#page=672) names the same tender, file and supplier. All 17 printed quantities, unit prices and line totals matched. It is a summary of the same award, not another contract. Its authorization field prints a 2024 identifier, distinct from the full 2025 act heading; preserve both as printed. The printed award does not supply exact catalogue numbers for the 17 reagent lines.

Byte hashes and scoped locators are retained for all four same-source capture pairs. Originals, unrelated case text and personal details are not redistributed. See the [related but distinct Illia and Argerich audit](d-j-ar-buenos-aires-tcoag-2026-12-08.md) for the same public-source reuse boundary. This is source-only; no app data, shipments, product catalogue joins, or export changes.

```sh
lane=lanes/d-j-ar-muniz-tcoag-20261211
python -B "$lane/replay.py" "$CAPTURE_DIRECTORY" | cmp - "$lane/receipt.json"
python -B -m unittest discover -s "$lane" -v
```
