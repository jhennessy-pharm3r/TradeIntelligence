# D/J — Anvisa device registration-source equipment receipt

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7331163102) · branch `dot/br-anvisa-equipment-receipt` · main `10c66821f6e9bd530e3f73de5665afa8fcf9183d`. Source-only; no runtime, upstream, claim/source register, staging, pins, or deployment change.

## Official originals and narrow reuse

Anvisa, *Produtos para Saúde Registrados no Brasil*. The [official description](https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2020/banco-de-dados-traz-informacoes-de-produtos-para-saude), [public CSV](https://dados.anvisa.gov.br/dados/TA_PRODUTO_SAUDE_SITE.csv), [matching dictionary v1.0](https://dados.anvisa.gov.br/dados/Documenta%C3%A7%C3%A3o_e_Dicion%C3%A1rio_de_Dados_Produto_para_Sa%C3%BAde_V1.0.pdf#page=5), and [Anvisa's open-data policy](https://www.gov.br/anvisa/pt-br/acessoainformacao/dadosabertos/dadosabertos) establish the official open dataset and its field meanings; Anvisa describes open data as reusable and redistributable. Attribution: **Anvisa — Produtos para Saúde Registrados no Brasil**. This is a short factual extraction, not a representation about reuse of logos, documentation, private data or raw records. The [federal catalogue metadata API URL tested without credentials](https://dados.gov.br/dados/api/publico/conjuntos-dados/produtos-para-saude-registrados-no-brasil) returned **401**. No dataset-specific licence label/version is asserted and no access gate was bypassed. No original dataset, document, forms, images, personnel, address, CNPJ, case/process, risk, validity, materials or procedures are redistributed.

| Original | Exact bytes | SHA-256 |
| --- | ---: | --- |
| `TA_PRODUTO_SAUDE_SITE.csv` | 27,913,658 | `26eb524f7516af31d3ae7bdd8b0e0de632755afdc83577e089a66e3d436b4812` |
| Field dictionary PDF (9 pages) | 596,704 | `89d44b62029f14efc2b30e3bf5fc28c3a25a83695a701ecb861975ef6fa62afc` |

The [source receipt](../../lanes/d-j-br-anvisa/receipt.json) pins exact capture times on **2026-12-02 UTC**. In the CSV, `DT_ATUALIZACAO_DADO` is consistently **11/30/2026 19:00:00** (November 30; source timezone not declared). This is the source data-refresh field, not the retrieval time, publication/effective date, authorization, expiry or a site date. The per-registration publication field is preserved verbatim in Brazilian day-first format and separately normalized to an ISO calendar date; it is not a legal effective date inferred by this work. No source refresh cadence is assumed from the capture.

## Exact checked scope

All three rows report technical label **Instrumento para hemostasia**, legal manufacturer field **DIAGNOSTICA STAGO S.A.S**, and **FRANÇA** in the separate country-of-legal-manufacturer field. The source pins distinguish holders named exactly as filed: **VR MEDICAL IMPORTADORA E DISTRIBUIDORA DE PRODUTOS MÉDICOS LTDA** and **STAGO BRASIL COMERCIO, IMPORTAÇÃO E EXPORTAÇÃO DE PRODUTOS DIAGNOSTICOS LTDA**. Holder is not a factory, distributor/actual importer role, parent or product identity. The legal-manufacturer country field is not a facility, manufacturing-step site evidence, shipment origin, route or country of activity for either holder. Brazil is the evidence jurisdiction.

| Exact registration | Commercial label as filed | Source holder | Published in source | CSV line including header |
| --- | --- | --- | --- | ---: |
| 80102511327 | FAMÍLIA STA COMPACT MAX | VR MEDICAL (full filed label in receipt) | 03/11/2014 | 63875 |
| 81457600063 | STA R MAX | STAGO BRASIL (full filed label in receipt) | 27/01/2025 | 77160 |
| 81457600070 | FAMILIA STA COMPACT MAX® | STAGO BRASIL (full filed label in receipt) | 17/02/2025 | 80144 |

Three accepted source rows / three exact registration numbers, two holder labels, one legal-manufacturer label. The two family labels are separate registrations with separate holder and publication fields, not model-variant records, and not a licence transfer. Neither a product bundle nor a model, SKU, UDI, legal status or cross-market identity is established. The two literal commercial-name controls `STA R MAX 3` and `STA COMPACT MAX 3` each found zero case-insensitive exact strings in the parsed **commercial-name field only**; no alias, model table, other vintage or complete portfolio was searched. The separate official model resource was not downloaded or used to infer variants.

The dictionary describes that repeated registration numbers can reflect different legal-manufacturer/country rows. No repeated number or exact duplicate occurs within these three reviewed rows. Within the original file's **116,958 physical data lines**, **116,957** parse to the exact 12-column contract. **116,954** parsed rows are outside scope. The parsed file has **101,470** distinct field values for registration number, **14,525** repeated values spanning **30,012** rows. These are structural counts scoped to this one capture, not customer, market, product or national completeness metrics. One malformed quoted physical line **49562** is quarantined without repair or source-field redistribution; the hash/line and structural reason are preserved. Its raw line did not intersect the exact checked registration or label tokens. It is excluded from the literal control denominator. Additional scope rows, a repeated target number, wrong holder/manufacturer/country or a scope hit on a malformed line would require re-review.

## Reproducibility

Python 3.11+, Poppler `pdftotext`, curl (online only). ISO-8859-1 is the byte decoding used to preserve Portuguese text; the file is semicolon-delimited. Parse each physical line strictly to quarantine malformed quoting without swallowing later source rows. The replay checks both exact response fingerprints before parsing and validates the required distinctions against the dictionary text on pages 5–6 without publishing it.

```sh
python -B lanes/d-j-br-anvisa/replay.py
python -B lanes/d-j-br-anvisa/replay.py --originals /path/to/two/exact/captures
python -B -m unittest discover -s lanes/d-j-br-anvisa -v
node --test tests/br-anvisa-equipment-receipt.test.mjs
```

Open originals may roll to a later snapshot or respond intermittently (an original dictionary retry returned HTTP 503). Exact cached replay remains available; do not silently repin on drift. No current permission, sale, material, person, fee, procedure, physical movement, geographic extrapolation or regulation assessment is made. A wider identity/model review or browser presentation is a separate evidence approval.
