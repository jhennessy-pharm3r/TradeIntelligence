# C/H/I · BOAMP UGAP administrative award roles

[Master issue lane claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7355979531). This source-only batch examines one exact publicly published French notice and two separate organizational identity contexts. It does not publish a runtime profile, introduce a trading partner, establish an operating site or change any public release count.

## What the authority actually records

[BOAMP 25-141260](https://www.boamp.fr/telechargements/FILES/PDF/2025/12/25-141260.pdf) has one exact structured DILA match for LOT-0053. eForms notice `f7067aa6-96eb-46ab-b48a-8875925d2509`, version 01, resolves the specific result `RES-0012` → offer `TEN-0012` → contract code `CON-0012`, printed reference `417384`. The tendering-party reference `TPA-0012` points to composite organization `ORG-0017`.

| Reported field | Bounded factual finding | Exact audit scope |
|---|---|---|
| Buyer | Union des Groupements d’Achats Publics (UGAP); notice organization `ORG-0002`, notice registration field `84051` | Physical PDF pp. 1, 30; structured contracting-party link |
| Contract holder | DIAGNOSTICA STAGO | Physical PDF p. 29, exact role after `Titulaire`; p. 37 repeats the composite |
| Co-contractor | STAGO BIOCARE | Physical PDF p. 29, exact role after `Co-traitance`; p. 37 repeats the composite |
| Composite registration field | `ORG-0017` / `1532037-1-53-1` is **one** source entry | Physical PDF p. 37; no separate registry identifier or award recipient is supplied there for either named firm |
| Signature date | **2025-10-27** | Contract reference on physical p. 29, date continuing on p. 30; p. 2 defines the printed award date as signing of the commitment instrument |
| Adjacent negative control | **2025-11-14** on p. 29 instead belongs to **417383** (reference on p. 28) | Joined by exact identifiers in both structured representations; never assign it to 417384 |

The notice’s issue/send date (2025-12-22, PDF p. 37 and eForms IssueDate) is distinct from the DILA publication-index fields (`dateparution` / `INDEXATION.DATE_PUBLICATION`, 2025-12-24). Neither is the commitment signature date; no effective period or present result is inferred. This is one award role chain, not two company awards, orders or deliveries. Eleven other same-notice contract chains are outside this bounded review, not unavailable.

## Separate legal-name and first-party controls

Three [official API Recherche d’Entreprises](https://www.data.gouv.fr/dataservices/api-recherche-dentreprises) exact minimal responses returned one legal-name entry each, for UGAP `776056467`, DIAGNOSTICA STAGO `305151409` and STAGO BIOCARE `841025711` (all SIREN). BioCare's registry reports legal creation on 2018-06-29. These are independent name and identity controls, not notice IDs or a claim of three independently identified parties in the notice. No present registry status, addresses or other detailed registry fields are projected. In particular, do not backfill the award composite `ORG-0017` with either SIREN or interpret either publisher registration field as an official national identifier.

The [Stago brands page](https://www.stago.com/stago-group/stago-group-brands-presentation/) describes BioCare as a group subsidiary (undated self-report observed at capture); [French key figures](https://www.stago.com/fr/chiffres-cles/) separately report creation in 2018 (year precision). These are attributed link-only factual summaries. Neither source is backdated to prove ownership or an affiliation interval on the signature date. Do not classify BioCare or UGAP here as an independently qualified external partner. No award values, contacts, product subjects, technical details, routes, delivery or operational inference are retained.

## Rights and replay

[DILA/BOAMP official API terms](https://www.data.gouv.fr/dataservices/api-bulletin-officiel-des-annonces-des-marches-publics-boamp) and the [official BOAMP archive register](https://www.data.gouv.fr/datasets/boamp), Licence Ouverte 2.0, assessed for this bounded public administrative extraction. Original document and response bytes remain off-repository; official links are audit references only. December 2, 2026 UTC proved two byte-identical 200 captures each for 38-page PDF, API JSON, each of three minimal legal-name responses and both first-party HTML pages. One 463,620-byte archived XML HTTP 200 supplies a third DILA representation of the same record, not a separate issuer; its second capture returned HTTP 503, not a contradictory record. It was not retried or bypassed. **Eight distinct source objects, 15 successful captures; one repeat unavailable.** Exact lengths, hashes and retrieval endpoints are in [source pins](../../lanes/c-h-boamp-ugap-roles/source-pins.json).

```sh
python3 -B lanes/c-h-boamp-ugap-roles/replay.py --originals "$BOAMP_ORIGINALS"
BOAMP_ORIGINALS="$BOAMP_ORIGINALS" python3 -B -m unittest discover -s lanes/c-h-boamp-ugap-roles -v
```

The replay derives exact administrative fields from JSON and XML, compares both, reconciles exact physically printed PDF contract blocks (including the adjacent date split), recomputes bytes, and restricts output to the [bounded source receipt](../../lanes/c-h-boamp-ugap-roles/receipt.json). A changed hash, missing/duplicate chain, wrong contract date or name/control mismatch fails closed. No runtime, Pages, release or deployment is part of this lane.
