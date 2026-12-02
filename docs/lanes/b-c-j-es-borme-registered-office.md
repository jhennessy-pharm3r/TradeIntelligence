# B/C/J: Barcelona historical registered-office correction

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7343061089) · `dot/es-borme-registered-office-receipt` · Source-only.

The frozen 41-row ImportDemo facility roster (SHA-256 in the [receipt](../../lanes/b-c-j-es-borme/receipt.json)) supplied one non-seed discovery lead, ordinal 36, STAGO-036. It does not evidence the exact legal entity, office or operations. The Spanish official electronic commercial-register gazette (BORME), Barcelona section, gave one bounded historical observation for **DIAGNOSTICA STAGO SL.**, registry sheet **H B 414823**: the as-corrected **registered office** was described as **EDIFICIO TORRE INBISA DE LA PLAZA EUROPA, 9-11, L'HOSPITALET DE LLOBREGAT**. Use the observed name exactly; do not normalize the discovery roster's other legal-form text, floor or postcode into this source.

| Source | Printed / physical locators | Recorded date as filed | Gazette publication |
| --- | --- | --- | --- |
| [Original notice BORME-A-2011-216-08](https://www.boe.es/borme/dias/2011/11/15/pdfs/BORME-A-2011-216-08.pdf#page=12) | Issue 216, p. 64296 / PDF p. 12, notice 451417, I/A 10 | 2011-10-31 | 2011-11-15 |
| [Correction BORME-A-2012-3-08](https://www.boe.es/borme/dias/2012/01/04/pdfs/BORME-A-2012-3-08.pdf#page=2) | Issue 3, p. 542 / PDF p. 2, notice 4990, I/A 12 | 2011-12-22 | 2012-01-04 |

The second notice explicitly names I/A 10, issue 216 with its publication date, and notice 451417. It is a correction, not a second move. The first notice's descriptor is not surfaced as a competing current address. Recorded and publication dates are not legal-effect, occupancy, opening or closing dates. This does not establish a physical facility, office use, present address/current standing, legal succession or parent, affiliates, role, market, coordinates, products or trade.

**Reuse.** [Basado en datos de la Agencia Estatal Boletín Oficial del Estado](https://www.boe.es). The [AEBOE notice](https://www.boe.es/informacion/aviso_legal/index.php?lang=es), *Condiciones de reutilización*, Primera.1 (general coverage and possible special conditions), Tercera.1/3.2 (commercial and noncommercial extraction/adaptation), Cuarta.1–8 and Quinta (attribution, faithful scope, normalized adaptation, available update metadata, no endorsement, privacy), applies to the selected published administrative facts. The original electronic BORME section separately describes its official originals from 2009. The reviewed PDF sections do not print separate reuse restrictions for these fields. This is a labeled factual adaptation, not an official gazette reproduction. No source files, image, unrelated corporate entries, auditor, personal names or certificate details are republished. The date locator references gazette publication, not a claim of source update.

## Replay and handoff

On December 2, 2026 UTC, two direct HTTPS captures each returned the two exact PDFs and the terms HTML (6/6 HTTP 200). Corresponding files matched byte-for-byte between captures; hashes and byte lengths are in the receipt. Poppler reported one valid embedded signature spanning each whole document; full certificate checks reported expiry at verification time, so replay intentionally verifies embedded content coverage, not present certificate validity or legal effectiveness. Save exact originals privately as `earlier`, `correction`, and `rights`; no originals in Git. Requires Python 3.10+, Git and Poppler (`pdftotext` and `pdfsig`).

```sh
lane=lanes/b-c-j-es-borme
python -B "$lane/replay.py" --upstream-checkout "$IMPORTDEMO" --originals "$ORIGINALS" | cmp - "$lane/receipt.json"
ES_BORME_ORIGINALS="$ORIGINALS" ES_BORME_UPSTREAM="$IMPORTDEMO" python -B -m unittest discover -s "$lane" -v
```

Verified one selected lead / one matched correction pair / two official notices / zero app records. Five focused offline tests per capture cover byte/rights, exact filed name/key/dates/locator, duplicate and peer isolation, backward-reference and changed-address negatives, and no unrelated projected fields. When a new capture differs, stop and review provenance rather than refreshing hashes automatically. Broader roster and modern Spanish register data are not covered. No runtime, canonical data, workflow, staging, deployment, or upstream change.
