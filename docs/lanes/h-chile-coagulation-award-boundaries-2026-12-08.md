# ChileCompra: two historical awards and their evidence limits

These are independent tender and award records from ChileCompra's CC0 public OCDS feed. An award aggregate is not a purchase order, payment record or shipment. Do not sum across the two awards or infer a relationship with Stago where it is not recorded.

## Hospital de Santa Cruz, 2017

[OCDS award 8158856](https://apis.mercadopublico.cl/OCDS/data/award/2107-173-LE17) lists line 35838841 as STA Satellite cuvettes, pack description 6×220, two boxes at CLP 365,631 each (CLP 731,262 for the line). Six suppliers are named at award level, including Tecnigen S.A.; the OCDS record does not assign a supplier to this line or print REF 39430. The indexed award act suggests both links but its original response was unavailable. Do not attach a line seller or exact catalogue reference from that index. The full multi-line award lists CLP 12,127,880, not the cuvette line amount. This is separate from the [2025 Santa Cruz award](p0-chile-santa-cruz-tender-source-qualification-2026-12-04.md).

## Valparaíso–San Antonio, 2022

[OCDS award 9018017](https://apis.mercadopublico.cl/OCDS/data/award/898-115-LR22) names the regional health service as the procuring body and Tecnigen S.A. as its sole listed supplier. The single line, 40268287, is a coagulation and ESR testing supply bundle that includes equipment on loan for Hospital Claudio Vicuña. CLP 684,722,230 is the aggregate award amount. The original award does not name a Stago brand, model or item-level prices. A separate indexed 2025 purchase order refers to the tender, but the order's original response was unavailable. Its line items, receipt and status are not admitted.

[Verification receipt](../../lanes/h-chile-coagulation-award-boundaries/receipt.json) records the separate tender, award, source-vintage and access evidence. The official canonical tender responses match byte for byte; each award differs only by an opaque attachment URL, which is not retained or followed. The contract endpoints returned application-level no results within HTTP 200; this does not establish no signed contract. Raw files, personal fields and third-party attachments are not redistributed. The facts add no runtime, canonical, purchase or shipment records.

```sh
python -B lanes/h-chile-coagulation-award-boundaries/replay.py /path/to/santa-cruz /path/to/claudio-vicuna
python -B -m unittest discover -s lanes/h-chile-coagulation-award-boundaries -v
```
