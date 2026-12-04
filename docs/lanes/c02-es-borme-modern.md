# C02: Four selected later Spanish BORME corporate-register notices

The exact **DIAGNOSTICA STAGO SL.** Barcelona registry sheet **H B 414823** has four newly checked gazette notices. The prior [initial office entry and its explicit correction](b-c-j-es-borme-registered-office.md) remain separate references for that sheet, not two additional notices in this cohort. The frozen STAGO-036 lead is discovery context only; we did not match any street or directory data to an establishment.

| Official source and section locator | Exact registry entry | Register's recorded date | Gazette publication date |
| --- | --- | --- | --- |
| [BORME 2023-206, notice 457984](https://www.boe.es/borme/dias/2023/10/27/pdfs/BORME-A-2023-206-08.pdf#page=25), printed p. 48860 | I/A 45 | 2023-10-19 | 2023-10-27 |
| [BORME 2024-236, notice 529673](https://www.boe.es/borme/dias/2024/12/09/pdfs/BORME-A-2024-236-08.pdf#page=26), printed p. 55800 | I/A 49 | 2024-11-29 | 2024-12-09 |
| [BORME 2025-152, notice 365918](https://www.boe.es/borme/dias/2025/08/12/pdfs/BORME-A-2025-152-08.pdf#page=13), printed p. 38164 | I/A 51 | 2025-08-05 | 2025-08-12 |
| [BORME 2026-190, notice 437301](https://www.boe.es/borme/dias/2026/10/01/pdfs/BORME-A-2026-190-08.pdf#page=17), printed p. 46058 | I/A 52 | 2026-09-23 | 2026-10-01 |

Each exact entry begins with **Nombramientos** (appointments). Office-change wording in neighboring notices is not part of these selected records. Four preselected notices, four independently replayed exact matches, zero unresolved **within the bounded selection**, one previously tracked corporate sheet. Not a complete register or company history, a new legal entity, a change in registered office, a current office/operating site, a finding about an officer or tenure, or evidence of an effective date, group, ownership, trade or regulated activity. Recorded and publication days are not effect or operating dates.

**[Basado en datos de la Agencia Estatal Boletín Oficial del Estado](https://www.boe.es).** The checked [AEBOE reuse conditions](https://www.boe.es/informacion/aviso_legal/index.php?lang=es) permit scoped extraction and adaptation for commercial and noncommercial reuse, with attribution, faithful adaption, source/update metadata when available, privacy and no endorsement. This is a clearly identified factual adaptation with normalized dates and no reproduced original notice, names beyond the exact company, location, technical, financial or personal details. The selected appendix sections provide publication dates; no separate last-update date for individual selected notices was verified.

On **2026-12-04 UTC**, the author observed ten HTTP 200 responses (four exact gazette PDFs and the publisher reuse terms repeated twice), forming five byte-identical pairs. The [receipt](../../lanes/c02-es-borme-modern/receipt.json) retains exact source pins and locators only. Offline checks validate retained bytes and the embedded signature span over each entire PDF, not HTTP status, present certificate trust, or legal-effect dates. Local originals are not included. No changes to app, canonical data, exports, release or upstream.

```sh
lane=lanes/c02-es-borme-modern
python -B "$lane/replay.py" "$CAPTURE_A"
python -B "$lane/replay.py" "$CAPTURE_B"
BORME_MODERN_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```
