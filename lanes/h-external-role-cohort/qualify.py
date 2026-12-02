"""Replay pinned known role leads and independently sourced identity controls."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from gleif_replay import replay as gleif

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PINS = {
    "public/data/release.json":"ac39e06fb10e47ce14a5e444659dcc628f0b8eaf7f5fbfc928a5ae39bda4a644",
    "lanes/b-h-market/observations.json":"ed92c2a59b97e6531ecc153c88dcb24c1093c874159f76c9f914035f1a1780d7",
    "lanes/b-c-h-j-drap-role/receipt.json":"3fa1bc9e89f65065bf60b51de5a159ff16d5505f585d4c03bb4b38cb324904c0",
    "lanes/b-h-pakistan-cuin/receipt.json":"2ac561d6eb12e2bd4406ce0efb7ed7de2d8b800ab616381d20bb95bb143372a5",
    "lanes/b-h-triolab-role/receipt.json":"1b1e41efee280773acb94f451a75919f27b75b73f12251597de6de98c70b63c8",
    "lanes/b-parent/observations.json":"0b1c0da6752de798cc59203d187245ebcf2f565d760fb50ef648a0b5c6e1d9e5",
    "lanes/h-i-akers-distribution/receipt.json":"3654740219818705d0b42862543f4ab86989ee7d27795f5e93ec7e360099b393",
}
FR = {
    "451465231":("45146523100046","2004-01-01","FROUARD","cd38cb818a3653f9a3bbebdc8be54d8d0b03f9483436598dad756276fdf51d9b"),
    "993815505":("99381550500017","2025-11-07","NEUILLY-SUR-SEINE","97e1d8a61a5f3772b116fcdb8a7faca1c79262cc33bb948285b7f5cdffeb6d2a"),
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def pinned_sources():
    result = {}
    for name,pin in PINS.items():
        raw = (ROOT / name).read_bytes()
        require(sha256(raw).hexdigest() == pin, "changed prior role receipt: " + name)
        result[name] = json.loads(raw)
    return result


def sirene(originals):
    records = []
    for key,(site,creation,commune,pin) in FR.items():
        raw = (originals / ("fr-"+key+".json")).read_bytes()
        require(sha256(raw).hexdigest() == pin, "changed French identifier source")
        result = json.loads(raw)["results"]
        require(len(result)==1 and result[0]["siren"]==key, "ambiguous French national identifier")
        row = result[0]
        require(row["nom_raison_sociale"]=="SD INNOVATION" and row["date_creation"]==creation
                and row["siege"]["siret"]==site and row["siege"]["libelle_commune"]==commune,
                "same-name negative control changed")
        records.append({"siren":key,"legalName":row["nom_raison_sociale"],"administrativeCreationDate":creation,
                        "registeredSeatSiret":site,"registeredSeatMunicipality":commune,
                        "source":{"url":"https://recherche-entreprises.api.gouv.fr/search?q="+key+"&per_page=1",
                                  "bytes":len(raw),"sha256":pin}})
    return {"publisher":"INSEE Sirene identity fields via French government Search API",
            "rights":"Etalab Open Licence version 2.0 for underlying INSEE Sirene identity fields",
            "rightsUrl":"https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret",
            "records":records,
            "limitation":"An exact matching string is compatible with two different legal identifiers; no control or foreign source join follows."}


def eligible(lead):
    # Reviewed adjudication only, not an inference from a relationship graph,
    # archive presence, generic negative search, or approximate name.
    return (lead["roleStatus"] == "verified-exact-stago-commercial-role"
            and lead["identityStatus"] == "verified-at-role-grain"
            and lead["ownershipStatus"] == "affirmative-external-on-role-date"
            and lead["reuseStatus"] == "released-factual-fields-cleared")


def build(originals):
    sources = pinned_sources()
    role_ids = {"partner-sd-makes-58832","partner-stago-distributes-aggregometer",
                "role-medigroup-authorization-2024","role-medigroup-submits-00801"}
    claim_map = {row["id"]:row for row in sources["public/data/release.json"]["claims"]}
    require(role_ids<=claim_map.keys(), "missing canonical role evidence")
    require(all(claim_map[i]["roleProfile"]["affiliation"]=="unverified" for i in role_ids),
            "canonical affiliation changed; previous hold needs review")
    local_gleif = gleif(originals)
    recorded_gleif = json.loads((HERE / "gleif-bounded-receipt.json").read_text())
    require(local_gleif==recorded_gleif,"GLEIF replay mismatch")
    require(len(local_gleif["relationships"])==2 and
            all(r["relationshipRegistrationStatus"]=="LAPSED" and r["corroborationLevel"]=="ENTITY_SUPPLIED_ONLY"
                for r in local_gleif["relationships"]), "consolidation vintage or verification changed")
    france = sirene(originals)
    saudi_keys = [c["id"] for c in sources["lanes/b-h-market/observations.json"]["claims"]
                  if c["id"].startswith("evidence-sfda-sa-")]
    pakistan_keys = [c["id"] for c in sources["lanes/b-c-h-j-drap-role/receipt.json"]["observations"]]
    require(len(saudi_keys)==2 and len(pakistan_keys)==3,"retained role cohort changed")
    leads = [
      {"id":"pk-martin-dow-specialities","leadJurisdiction":"PK","roleEvidenceJurisdictions":["PK"],"roleReceipts":pakistan_keys,
       "roleStatus":"dated-regulator-importer-rows",
       "roleDates":["2025-06-30","2025-07-16"],"dateType":"board-meeting",
       "identityStatus":"held-establishment-to-legal-id-join",
       "sourceScopedIds":[{"kind":"DRAP establishment key","value":"ELI-00160"},
                          {"kind":"SECP historical printed CUIN","value":"63262"},
                          {"kind":"same-CUIN candidate as self-reported","value":"0063262"}],
       "ownershipStatus":"held-no-date-covering-control",
       "reuseStatus":"retained-primary-role-facts-and-bibliographic-pointers-only",
       "nextProof":"Official record joining the 2025 DRAP name and establishment key to the legal CUIN and dated controlling entity, not the historical share-acquisition list alone."},
      {"id":"sa-mediserv","leadJurisdiction":"SA","roleEvidenceJurisdictions":["SA"],"roleReceipts":saudi_keys,
       "roleStatus":"dated-regulator-combined-role",
       "roleDates":["2025-09-14","2026-02-15"],"dateType":"notice-publication",
       "identityStatus":"held-brand-and-affiliate-name-collision",
       "sourceScopedIds":[{"kind":"SFDA alert","value":"SA-07-09-25-1038"},
                          {"kind":"SFDA alert","value":"SA-09-02-26-1249"}],
       "ownershipStatus":"held-corporate-statements-differ-in-subject-and-scope",
       "reuseStatus":"retained-regulator-facts-and-corporate-bibliographic-pointers-only",
       "nextProof":"A date-covering Saudi public registration or ownership filing distinguishing the SFDA-listed firm from the Stago affiliate and showing whether a distinct holder or successor is actually involved."},
      {"id":"vn-medigroup-vietnam","leadJurisdiction":"VN","roleEvidenceJurisdictions":["VN"],"roleReceipts":["role-medigroup-authorization-2024","role-medigroup-submits-00801"],
       "roleStatus":"limited-authorized-registration-and-separate-filing",
       "roleDates":["2024-10-25","2026-04-29"],"dateType":"letter-and-filing-distinct",
       "identityStatus":"held-company-filing-key-only",
       "sourceScopedIds":[{"kind":"2026-09-11 disclosed company tax-or-permit field","value":"0312949234"},
                          {"kind":"health-portal platform submitter key","value":"2370"},
                          {"kind":"health-portal declaration ID for the disclosed company ID","value":"701567"}],
       "ownershipStatus":"held-no-date-covering-control",
       "reuseStatus":"bibliographic-metadata-and-bounded-administrative-locator-only",
       "nextProof":"An official company extract for the exact legal identifier with ownership as of each role date. Neither the filing identifier nor the letter proves external status, distributorship or a customs role."},
      {"id":"fr-sd-innovation","leadJurisdiction":"FR","roleEvidenceJurisdictions":["VN",None],"roleReceipts":["partner-sd-makes-58832","partner-stago-distributes-aggregometer"],
       "roleStatus":"family-page-and-dated-manufacturer-role",
       "roleDates":["2019-08-01","2026-05-26"],"dateType":"page-update-and-filing-distinct",
       "identityStatus":"held-same-name-negative-control",
       "sourceScopedIds":[{"kind":"French manufacturer lead SIREN","value":"451465231"},
                          {"kind":"different same-name French SIREN","value":"993815505"}],
       "ownershipStatus":"held-no-date-covering-control",
       "reuseStatus":"sirene-identity-fields-open-licence-and-role-bibliographic-pointers",
       "nextProof":"A primary controlling-owner record with exact SIREN and dated coverage, and documentary scope for the applicable legal Stago commercial actor; the name alone cannot bridge systems."},
      {"id":"fi-triolab-oy","leadJurisdiction":"FI","roleEvidenceJurisdictions":["EE",None],"roleReceipts":["ted:136730-2026:LOT-0000:CON-0001"],
       "roleStatus":"hospital-procurement-and-separate-self-reported-cooperation",
       "roleDates":["2026-02-19"],"dateType":"tender-contract-conclusion-not-stago-contract",
       "identityStatus":"verified-at-role-grain",
       "sourceScopedIds":[{"kind":"Finland Business ID","value":"0629706-0"},
                          {"kind":"GLEIF legal entity identifier","value":"549300Q55HMLLB080N20"}],
       "ownershipStatus":"held-lapsed-accounting-consolidation-and-fy2025-point",
       "reuseStatus":"gleif-cc0-ted-attribution-and-corporate-bibliographic-pointers",
       "nextProof":"An exact Stago counterparty/role and date in an eligible dated record, with unambiguous affirmative external control on that date. Do not promote a hospital buyer or lapsed GLEIF record."},
      {"id":"us-akers-biosciences","leadJurisdiction":"US","roleEvidenceJurisdictions":["US"],"roleReceipts":["RNS:8393I","SEC:000149315218009983","SEC:000149315218011834"],
       "roleStatus":"issuer-reported-arrangement-counterparty-unresolved",
       "roleDates":["2018-03-26"],"dateType":"announcement-not-contract-date",
       "identityStatus":"held-stago-inc-versus-sa",
       "sourceScopedIds":[{"kind":"issuer SEC CIK","value":"0001321834"}],
       "ownershipStatus":"held-no-date-covering-control",
       "reuseStatus":"document-locators-and-retained-factual-summaries-only",
       "nextProof":"A lawful public filed exhibit or transaction record resolving the specific Stago legal counterparty and evidence identifying the historical control relationship on that date."},
    ]
    return {"schemaVersion":1,"reviewedOn":"2026-12-02","intent":"Gaps and exact identifiers only; no Trading Partners admission",
            "sourcePins":PINS,"franceSameNameControl":france,"gleifReceipt":"gleif-bounded-receipt.json",
            "reviewedLeadCount":len(leads),"admittedTradingPartnerCount":sum(eligible(x) for x in leads),
            "leads":leads}


def main():
    cmd = argparse.ArgumentParser(description=__doc__)
    cmd.add_argument("--originals",type=Path,required=True)
    cmd.add_argument("--write",action="store_true")
    args = cmd.parse_args()
    out = build(args.originals)
    target = HERE / "qualification-receipt.json"
    if args.write:
        target.write_text(json.dumps(out,indent=2)+"\n")
    else:
        require(json.loads(target.read_text())==out,"cohort adjudication differs from reviewed receipt")
    print(json.dumps({k:out[k] for k in ("reviewedLeadCount","admittedTradingPartnerCount")}))


if __name__ == "__main__":
    main()
