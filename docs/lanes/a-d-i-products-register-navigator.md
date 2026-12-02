# Products: one navigator for four supporting equipment registers

A/D/I [coordination claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7348084853). The Products jurisdiction selector already differentiated published and supporting options, but supplied no visible row grains or dates. The four readers previously offered four separate overview entry panels. This batch replaces those entry panels with one compact **Equipment records by regulator** navigator; the existing exact in-app readers remain the destination. There is no change to the published release, jurisdictions, search parser, URLs, export logic or upstream apps.

| Existing reader | Counted supporting grain | Baseline selection from runtime | Date shown in navigator |
| --- | --- | ---: | --- |
| Health Canada MDALL | Exact licence–device pair | 4 | Response capture date |
| Brazil Anvisa | Reviewed registration row | 3 | CSV capture date (UTC) |
| Italy Ministry of Health | Exact device identifier and register type pair | 10 | Source report date and capture date |
| Taiwan FDA | Exact licence ID; paired source locations are not separate licence counts | 6 | ZIP packaging date and original capture date |

The displayed counts are derived from each source reader's checked runtime adapter, never summed, and not company products, authorizations or current market availability. Exact source dates and evidence limits remain visible. Recorded, reported and retrieved dates are different events. No source reacquisition was performed; this uses the previously reviewed public supporting projections only.

Search calls the exact existing reader filter using the current text. If zero rows match a selected query, this does not establish absence in the register; exact source negative controls remain in the destination rather than being counted as equipment. Only the selected jurisdiction is visible when its filter is active. An entry preserves the query in the existing hash URL; keyboard focus moves to the opened supporting reader and Back restores the same opener and search. The same-country jump changes no URL. The four country-specific proofs and original optional audit links remain unchanged.

Tests independently compare the navigator and existing adapter counts, cover the exact key/state boundaries, and run production 320px and 1440px with source traffic blocked and offline navigation. The existing four reader journeys continue to check the actual row locators, identifiers and provenance through the shared entry. The canonical release JSON comparison is byte-for-byte; no new product, evidence or export records.
