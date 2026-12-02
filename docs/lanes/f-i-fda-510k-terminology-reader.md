# F/I: in-app FDA 510(k) date and code help

[Master tracker claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7340591371) · [reviewed #142 originals and source limits](f-i-fda-510k-terminology.md).

In **Products & materials**, expand **How to read FDA 510(k) dates and codes** on an exact FDA decision detail or just below **Shared FDA archive** on a U.S. historical 510(k) view with matching rows. Examples: `#/products?q=K212183&country=US&record=fda-decision-jpa-k212183` and `#/products?q=K010324&country=US`. The same offline-readable disclosure uses only the two pinned sources. It distinguishes receipt from decision date without filling in missing dates; literal codes describe their respective publications. The PDF’s creation metadata and the FDA format date are not submission dates, legal dates or publication dates for a product. A source label is not a present FDA action/status or a recoding rule. The optional audit shows both source locations, capture date and SHA-256; originals are not redistributed.

The help is not a finding or search field, an extra 510(k) decision or a De Novo explanation. Existing source records, exact selected decision counts, archives, decision letter, canonical release, export schema, route and scope behavior, staging, and public site are unchanged.

Run `npm run validate && npm test && npm run build`, then `npx playwright test tests/fda-510k-terminology-reader.spec.ts`. Added tests cover sources and non-equivalence rules, both 510(k) entry paths, canonical decision-letter coexistence, search, native Back, focus, offline audits at 1440/320px, and empty/other-country/De Novo/Evidence negatives.
