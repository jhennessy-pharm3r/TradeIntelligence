# P0 C02: Austrian and Luxembourg Stago registry evidence

Source-only evidence. These are official or public register observations, not a market/product record or a complete hierarchy. The cohort has two exact corporate profiles; three GLEIF selectors check the same one Luxembourg entity, not three entities.

| Witness | Exact fact | Date semantics |
| --- | --- | --- |
| [Austria EVI, Organisationsdaten](https://www.evi.gv.at/f/365418f#organisationsdaten) | Stago Österreich GmbH, Firmenbuch **365418f**; status displayed as *Eingetragen* | Company registry entry **20 July 2011** |
| [Austria EVI, Personen → Gesellschafter/in](https://www.evi.gv.at/f/365418f#personen) | One corporate shareholder row names Diagnostica Stago Luxembourg S.á r.l., spelling as filed. The row does not provide a Luxembourg registry key. | Shareholder **registry entry 3 February 2016**; not an acquisition closing date |
| [Luxembourg Mémorial C 2687, PDF page 31](https://memorialc.public.lu/memorial/2015/C/Pdf/c268701A.pdf#page=31) | Diagnostica Stago Luxembourg S.à r.l., **RCS B199193**. Pages 34–35 show Holding Groupe Diagnostic S.A.S., **SIREN 808514277**, as founding subscriber. Page 39 closes the same filing, locator **150148664**. | Deed **24 July 2015**; filed **11 August 2015**; issue dated **1 October 2015** |
| [GLEIF exact LEI](https://api.gleif.org/api/v1/lei-records/213800BDV5XSCZ6DU571), reverse exact RCS, and legal-name selector | All three give the same Luxembourg identity **213800BDV5XSCZ6DU571 ↔ B199193**, country **LU**, registry authority **RA000432**. The name selector and RCS selector each have one result, which is checked for this exact record. | Golden Copy **4 December 2026, 08:00 UTC**. The creation date shown by GLEIF is not the deed or Gazette issue date. |

The Austrian shareholder spelling differs from the Luxembourg spelling by the accent on the same literal name token; exact name after accent/case normalization initially ties the Austrian row to the sole Luxembourg selector result. The official Luxembourg filing and GLEIF then agree on the Luxembourg entity and its registry key. That is *not* a reverse Luxembourg declaration of the Austrian shareholding. The French founding subscriber is a separate, dated role; a fresh distinct official French API query timed out once and was not retried. The exact French number already has a separate [official administrative source lane](c02-fr-legal-admin-denominator.md). None of this establishes the transaction close, legal ownership interval, a current French shareholder, percentage or ultimate ownership, operating site, manufacturing, registrant/authorization, product, delivery, or trade.

## Rights, trace and checks

The [EVI official platform description](https://www.evi.gv.at/ueber) establishes publisher role and [retrieval FAQ](https://www.evi.gv.at/faq/verlautbarungen) distinguishes selected Firmenbuch profile information from a complete registry. Its [publication terms](https://www.evi.gv.at/agb) are not a license to republish the page or third-party filings. GLEIF publishes LEI metadata under [CC0 1.0](https://www.gleif.org/en/meta/lei-data-terms-of-use). Keep only factual fields, minimal source labels and precise locators in the source-only [receipt](../../lanes/c02-at-lu-stago-register/receipt.json). No whole-file, officer, address, third-party text, paid extract, financial fields or raw HTML/PDF/JSON included. EVI's filed role is held from client display pending the source-specific review. No runtime or release changes.

The following replays only the six already retained official bodies with their exact byte counts and SHA-256, no requests. An altered body requires a new verification, not replacement. Date, corporate role and single-result scopes have negative controls.

```sh
lane=lanes/c02-at-lu-stago-register
python -B "$lane/replay.py" "$ORIGINALS" | cmp - "$lane/receipt.json"
STAGO_AT_LU_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```
