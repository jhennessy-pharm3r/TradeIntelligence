# P0 C02: Portugal Stago supplier identity and duplicate-name control

**Source-only; not published to the application.** IMPIC's [Portal BASE entity inventory](https://dados.gov.pt/en/datasets/contratos-publicos-portal-base-impic-entidades/) is a Portuguese public-procurement administrative aggregation. Its 29 November 2026 XLSX snapshot was scanned once in full: **218,401 data rows**, two exact normalized names, and exactly the same two rows found looking up their distinct NIFs. A valid NIF checksum does not prove a name match.

| Exact worksheet row / NIF | Publisher fields | Independent control | Disposition |
| --- | --- | --- | --- |
| 160610 / **509952976** | 331 source contract records, 331 awardee, zero contracting authority | [BASE document 2311812, p. 1](https://www.base.gov.pt/Base4/pt/resultados/?ext=.pdf&id=2311812&type=doc_documentos#page=1) shows the same exact name and NIF in the second contracting party block of AD 1158-2025. It separately dates the first party's board meeting 3 April 2025. | Corroborated name/NIF/supplier-side role only. Board date is not signature, performance or delivery. |
| 137023 / **506927288** | Seven source contract records, seven awardee, zero contracting authority | [Diário da República II 220/2006, listing 208/2006, PDF page 26](https://files.diariodarepublica.pt/2s/2006/11/220000000/2561325686.pdf#page=26) prints that NIF against a different historical corporate label. The publication date is 15 November 2006. | Hold: no verified continuity/identifier-history bridge. Do not add the seven source-listed awardee records to the corroborated Stago number, and do not infer that no relationship could have existed. |

These are **publisher aggregate counts, not unique purchases, completed contracts, deliveries, shipments, commercial contracts, product relationships, awards per year, or measures of market size**. Do not sum different parties merely because names look identical, combine the counts with the supporting PDF, or infer direct ownership, operating sites, addresses, manufacturer status, authorization or current trading status. The Ministry of Justice's [publications search form](https://publicacoes.mj.pt/Pesquisa.aspx) presented an anti-automation control; no submissions or bypass attempted. A separate direct award-document retrieval timed out, was not retried, and is not evidence of absence.

## Rights and reproducibility

The workbook is catalogued as other-pd (Public Domain); credit IMPIC/Portal BASE and the exact dated resource. That label covers the workbook, not the separate contract PDF, MOJ form, or Gazette file. Only administrative facts and evidence locators are retained. No personal details, document text, monetary fields, technical descriptions, archive/workbook payload, charts or application records were published. The historical alternative label is compared locally but not serialized or displayed.

Five exact authority responses are pinned in the [receipt](../../lanes/c02-pt-stago-base-identity/receipt.json). Replay is offline and checks source SHA-256, ZIP CRC, the exact tabular schema, both selector directions, exact party/role/date, historical mismatch and the search boundary. It requires Python, openpyxl 3.1.5 and pdftotext.

```sh
lane=lanes/c02-pt-stago-base-identity
python -B "$lane/replay.py" "$ORIGINALS" | cmp - "$lane/receipt.json"
STAGO_PT_BASE_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```
