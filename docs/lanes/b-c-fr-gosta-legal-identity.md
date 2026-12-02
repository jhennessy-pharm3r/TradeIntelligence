# B/C: French legal-name observations for SIREN 401011168

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7348402229). This is an eight-original, source-only receipt, not an Organization or Trading Partners change. Review date: December 2, 2026 UTC.

## Name and dates at their actual grain

| Date | What the original primary source establishes | What it does not establish |
|---|---|---|
| 2025-07-24 | [DILA BODACC B n°20250140, notice 2276](https://www.bodacc.fr/pages/annonces-commerciales-detail/?q.id=id:B202501402276): SIREN **401011168** shown as **STAGO INTERNATIONAL**, RCS Nanterre; registered seat 3 allée Theresa, Asnières-sur-Seine. | This publication about management is not a name decision or an undated alias for another SIREN. |
| 2026-10-28 | [DILA BODACC A n°20260226, notice 3205](https://www.bodacc.fr/pages/annonces-commerciales-detail/?q.id=id:A202602263205) records this as the **registered-seat transfer effect**. [INPI RNE](https://data.inpi.fr/entreprises/401011168) separately displays the prior registered-seat SIRET `40101116800028` as closed that date and the new registered-seat SIRET `40101116800036` with that administrative start. | No original resolution was available to verify the rename adoption, signature, or effective date. A seat field is not a name-effect field. “Seat and principal establishment” is an administrative status, not an operating or production activity match. |
| 2026-11-02 | [INPI RNE](https://data.inpi.fr/entreprises/401011168) indexes a previous-seat list, certified modification decision and updated statutes as deposits dated November 2. Three exact public document routes returned HTTP 500 on first access; no original document bytes admitted and no retries. | The portal’s deposit date is not an adoption, signature or legal-effect date. The underlying document dates and filing clock time are not verified. |
| 2026-11-18 | RNE profile’s displayed last-update date. | Not the deed, new entity date, effective change, or publication date. |
| 2026-11-25 | [DILA BODACC A n°20260226, notice 3205](https://www.bodacc.fr/pages/annonces-commerciales-detail/?q.id=id:A202602263205): same SIREN **401011168** shown as **GOSTA**, RCS Paris, registered seat 231 rue Saint-Honoré, Paris. Notice type is registration following an out-of-jurisdiction seat transfer. | The notice includes historical registration and activity fields (1995-05-12 and 1995-04-14 respectively), not a 2026 entity creation or the date of Paris registration execution. Its publication date is not a signature or a filing date. |
| 2026-12-02 | [Government exact SIREN lookup](https://recherche-entreprises.api.gouv.fr/search?q=401011168): current-name observation **GOSTA**, active administrative unit, registered-seat SIRET `40101116800036`. | Not proof of dated ownership, direct parent, an Australian relationship, commercial activity, or the registered seat’s operation as a physical site. |

The same-number official observations establish the former and later names, **not** an independently verified exact legal-name effective date. An outside reproduced legal notice was seen separately and is not admitted here as an original filing or a basis for publishing a date. Do not add a global synonym, merge with the controls, infer a control interval, or back-cast current legal control from the later name.

## Exact controls

- **850331356 GOSTA**, a different SIREN. [Exact government lookup](https://recherche-entreprises.api.gouv.fr/search?q=850331356) records administrative closure on **2023-12-15**. [DILA BODACC B n°20230248, notice 2843](https://www.bodacc.fr/pages/annonces-commerciales-detail/?q.id=id:B202302482843) is the distinct deregistration publication on **2023-12-24**. Same displayed name and an Asnières address are not identity or present parentage.
- **989844345 STAGO HOLDING**, a different SIREN. [Exact government lookup](https://recherche-entreprises.api.gouv.fr/search?q=989844345) and [DILA BODACC A n°20260092, notice 4207](https://www.bodacc.fr/pages/annonces-commerciales-detail/?q.id=id:A202600924207) separately identify that entity, with the BODACC notice published **2026-05-17**. Do not attach its name, seat, records or a control claim to 401011168.

## Attribution, exact replay and limits

- Four single-notice official BODACC responses: Direction de l’information légale et administrative, BODACC, publication dates identified above. [API and Licence Ouverte 2.0](https://www.data.gouv.fr/dataservices/api-bulletin-officiel-des-annonces-civiles-et-commerciales-bodacc).
- Three exact government Recherche d’entreprises responses: [DINUM public API](https://recherche-entreprises.api.gouv.fr/docs/), captured December 2, 2026. One INPI public RNE profile/index original, capture December 2, 2026; RNE deposit titles/dates and as-filed facts only with [INPI attribution and reuse terms](https://data.inpi.fr/content/editorial/licences_reutilisation_donnees_inpi).
- The receipt contains exact URL, byte length and SHA-256 for each original. No notice bodies, PDFs, HTML, personal/birth data, individual contact details, or denied document output are redistributed. This does not generalize to unrelated legal, ownership or publication records or any bulk access. Numeric/template-date changes fail closed. Any later approved copy of the filed originals must be separately identified and reviewed.
- **8** originals accepted at individual source record/portal grain; **3** indexed document bodies unavailable; **0** application claims, partners, entities, map points or export rows added. No authentication, paid access or retries.

```sh
lane=lanes/b-c-fr-gosta-legal-identity
PYTHONDONTWRITEBYTECODE=1 python "$lane/replay.py" --cache "$RETAINED_ORIGINALS"
FR_GOSTA_ORIGINALS="$RETAINED_ORIGINALS" PYTHONDONTWRITEBYTECODE=1 python -m unittest discover -s "$lane" -v
```

Use the receipt’s source keys as the retained original filenames. Replay compares the exact bytes seen on the review date; later government response bytes may differ. No source is fetched by this script. No publishable rename-effective value is produced.
