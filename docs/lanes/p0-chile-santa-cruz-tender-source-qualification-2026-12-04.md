# ChileCompra: Hospital de Santa Cruz's Stago cuvette tender and award

Checked December 7, 2026 UTC. **Source qualification only; no app runtime or published count changes in this pull request.**

## One award, two distinct cuvette lines

The [official buyer notice](https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=SvcTCXIAf6e9PAYadM3gXA%3D%3D) printed tender **2107-99-LE25**, display items 11 and 12. The [ChileCompra OCDS tender](https://apis.mercadopublico.cl/OCDS/data/tender/2107-99-LE25) confirms one open contracting ID `ocds-70d2nz-2107-99-LE25`, nine releases of that process, publication timestamp as filed `2025-07-19T17:55:51Z`, and buyer **Servicio de Salud Hospital de Santa Cruz** (`CL-MP-3102`). The item descriptions in the OCDS tender array are generic; buyer notice wording, bidder rows and the separate official award identify the named cuvettes. The shared UNSPSC code is not a product identifier.

The [official OCDS award](https://apis.mercadopublico.cl/OCDS/data/award/2107-99-LE25), release `2610f2eb-9562901`, links exact award `77632565` to that OCID, lists **Tecnigen S.A.** (`CL-MP-39668`) as supplier, and reports `2025-08-08T14:38:59Z`. The tender and award each contain both native item IDs. These are two lines under one award, not two awards.

| Buyer display item | Native item ID | Wording translated from award | Awarded rolls | Reported CLP per roll | Calculated CLP for line |
| --- | --- | --- | ---: | ---: | ---: |
| 11 | 42947652 | STA Compact Max cuvettes | 15 | 465,441 | 6,981,615 |
| 12 | 42947653 | Stago STA Satellite Cuvettes | 4 | 569,074 | 2,276,296 |

The award-level CLP 17,840,780 covers additional lines and is not the sum of these two lines. The products are cuvettes, not purchases of analyzers. Neither award line gives REF 39430 or establishes an authorization, shipment, payment, delivery, installation, ownership or enduring trading partnership. The public contract endpoint returned an application-level 404; that does not establish that no contract exists. Do not merge these two records with product-family, Australian or Vietnamese records.

## Original response witnesses

Both official OCDS packages report the Dirección de Compras y Contratación Pública as publisher and [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) as the package licence. [ChileCompra's open-data guidance](https://www.chilecompra.cl/datos-abiertos/) describes published tender metadata. No supplier attachments, personal fields, or raw files are included in this pull request.

| Response | Bytes | SHA-256 |
| --- | ---: | --- |
| [Tender](https://apis.mercadopublico.cl/OCDS/data/tender/2107-99-LE25) | 188,502 | `95af01eb2691af9b75e987a9c3d189f71073dd503a0b55475789880d17e0d89f` |
| [Award](https://apis.mercadopublico.cl/OCDS/data/award/2107-99-LE25) | 25,731 | `15253906fbb4f5a75e23a3fbc8805ac3a5e684585268e18fa71eb153a57e163f` |
| [Canonical award URI declared by ChileCompra](https://api.mercadopublico.cl/APISOCDS/OCDS/award/2107-99-LE25) | 25,723 | `68618bc4154fbd1d0baab3c2456c19e7f8e5d5911b2d71340566585e0b24ea4a` |

The publisher-declared canonical tender was byte-identical. The two award captures differ only in three opaque attachment URLs that were neither followed nor retained in the evidence projection. All other JSON fields were equal. Review by native item and award IDs rather than expecting regenerated delivery URLs to match.
