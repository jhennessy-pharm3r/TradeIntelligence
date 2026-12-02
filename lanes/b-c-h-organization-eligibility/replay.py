"""Reconcile 41 discovery candidates against grain-specific public administrative evidence."""
import argparse
from collections import Counter
from datetime import date
import hashlib
import json
from pathlib import Path
import re
import subprocess
import unicodedata

LANES = Path(__file__).resolve().parents[1]
ROSTER_COMMIT = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
ROSTER_PATH = "data/stago/facility_registry.json"
ROSTER_SHA = "1683bf718570305bf22a6d6c8e56eeb71cc433b3db613312a723ee9227cde997"
API = "https://recherche-entreprises.api.gouv.fr/search?q="
FR_PROVENANCE = {
    "producer": "Insee (Sirene)", "distributor": "DINUM (Recherche d’entreprises)",
    "dataset": "https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret",
    "licence": "https://www.etalab.gouv.fr/licence-ouverte-open-licence/",
    "scope": "Licence Ouverte 2.0 for the underlying selected Sirene facts, not API or directory raw content.",
}
BASE = {
    "fda": ("c-fda-identity/registration-identity-receipt.json", "4cfc1199efdb4e17220d8900397e969ce69adbf0396e25ce0708335af740ccfd"),
    "fr1": ("c-b-i-fr-sirene/receipt.json", "0811c29d9980fb21f21714ed8b5bae73cc421e8943418dea9e497f72fa57a3f3"),
    "fr2": ("c-i-fr-sirene-seat-secondary/receipt.json", "7cc423151ef9d740760e8a5ee2654a35b1ad98b256f33bcaf0bcfdfc59aca978"),
    "gb": ("b-c-i-uk-stago-register/receipt.json", "bb982abaee5169022a78953cadf9911b5d138056d7f14fc1a3ae7b5c7c7861af"),
    "es": ("b-c-j-es-borme/receipt.json", "d2f85674ef289f459aa26a331b48b3ab680a4aabb3f0c9a2f8c9310ef64076cf"),
    "ie": ("b-i-ie-tcoag-cro-history/receipt.json", "78c96e0856c408f15edf2c07f9024ddac092e24e6a6f149ec122b21418f16d68"),
    "ca": ("b-h-i-stago-canada/receipt.json", "a0dbd6a11f9b7a972a1db5a5540f263a8ebf018403c35fd27697dc2d9fb79b12"),
    "ie-refusal": ("c-historical-refusal/refusal-address-runtime.json", "6f23c46245c3acc16a6a80ac0481dfeec78489f2972165d06787ccfe39a2dcd7"),
}
NEW = (
    (12, "304578438", "30457843800026", "AGRO BIO", "1975-01-01", "1997-11-03", "LA FERTE-SAINT-AUBIN", True),
    (13, "347897985", "34789798500045", "BIOCYTEX", "1988-03-01", "1992-11-01", "MARSEILLE", True),
    (22, "511603987", "51160398700021", "ARTEION", "2009-03-01", "2011-07-15", "PARIS", False),
)
PINS = {
    "304578438": (3520, "24e5c250eb222677afb528fad076a804b93f074187a74a2481c1b677480da4e7"),
    "30457843800026": (4335, "5e082b2cac5dc5ae2ac655ca87049444c2698f6a52d28c8d2a895c266ab6e0e5"),
    "347897985": (3223, "ab97da821a54448593dc687e218dd6f066b644b9d0c44142be1f9ef3e222e5b2"),
    "34789798500045": (4020, "0a87cf392249212ca794903e78b5847613e556926958a5e153cf1607dab7ded4"),
    "511603987": (3486, "8eab5b41692e6ad010cc1591d15f50624ad892efeb8183239cbf7dc09c3b6517"),
    "51160398700021": (4269, "036ac035c7ed156a24da81ede3a1e8153560d56525780b8e18a03afd1cca603d"),
}
ISSUE = "https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-"
HOLDS = {
    4: ("fda_snapshot_no_f_record", "Exact dated FDA establishment source for unresolved FEI, not a name or nearby SIRET."),
    24: ("reuse_not_verified", "An applicable licence for the exact Australian ABN lookup facts, not an unrelated bulk licence."),
    27: ("scoped_federal_name_nonmatch", "Exact official Canadian incorporation jurisdiction/key and applicable open source."),
    34: ("reuse_restricted", "Separately reusable official Portuguese source, not extraction from the IRN portal."),
    37: ("ordinary_public_query_blocked", "Exact Swiss primary row through an authorized public route, never a query workaround."),
    41: ("historical_recall_lead_not_replayed", "Exact original dated FDA recall FEI/name row; no weekly or physical site inference."),
}
HOLD_REFS = {4: ISSUE+"7336606444", 24: ISSUE+"7343118438", 27: ISSUE+"7343733102",
             34: ISSUE+"7343678860", 37: ISSUE+"7342819855"}
CONTEXT = {
    7: ("historical_refusal_exact_fei_only", "Weekly filing remains unresolved; do not substitute an old reported refusal address."),
    15: ("sirene_context_no_roster_crosswalk", "Independent exact correspondence with registered establishment, not the discovery label."),
    17: ("sirene_context_no_roster_crosswalk", "Independent exact correspondence with registered establishment, not a shared business address."),
    19: ("near_name_not_same_location", "An exact official key for this separate label; do not borrow the other Agro-Bio seat."),
    20: ("issuer_acquisition_context_only", "Primary register key plus attributable exact owner/name/date; not operations or address."),
    22: ("registered_address_disagrees", "Keep reported registry label distinct; exact authoritative corroboration of the differing street label."),
    36: ("historical_gazette_only", "Contemporary registry reconciliation to roster variant; the 2012 correction proves no current address."),
    39: ("issuer_historical_context_only", "Exact eligible Turkish register key and original; the issuer chronology is separate."),
    40: ("legal_name_correspondence_only", "Registered-office proof independent of the existing verified company registration."),
}
EXTRA_CONTEXT = {
    20: "docs/lanes/b-i-thrombinoscope-acquisition.md",
    39: "docs/lanes/bh-market-evidence.md",
}
COLLISIONS = (
    ((3, 16, 41), "overlapping_street_labels_not_an_identity_join"),
    ((5, 15, 17), "same_legal_unit_context_is_not_same_establishment_or_fei"),
    ((7, 9), "separate_exact_feis_in_one_reported_locality"),
    ((12, 19), "similar_company_labels_not_same_registered_establishment"),
    ((17, 18), "same_street_label_not_same_legal_unit"),
)


def need(ok, message):
    if not ok:
        raise ValueError(message)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def pairs(items):
    d = {}
    for k, v in items:
        need(k not in d, "duplicate source JSON key")
        d[k] = v
    return d


def decode(raw):
    return json.loads(raw, object_pairs_hook=pairs)


def legacy_rows(raw):
    need(sha(raw) == ROSTER_SHA, "frozen candidate roster changed")
    rows = decode(raw)["facilities"]
    need(len(rows) == 41 and len({x["id"] for x in rows}) == 41, "must retain all 41 unique discovery rows")
    for i, row in enumerate(rows, 1):
        need(row["id"] == tag(i) and re.fullmatch(r"[A-Z]{2}", row["country"]), "wrong ordered roster identity")
    return rows


def tag(i):
    return "STAGO-" + str(i).zfill(3)


def checked_raw(path, expected, label):
    raw = path.read_bytes()
    need(sha(raw) == expected, "unreviewed bytes for " + label)
    return raw


def plain(value):
    text = unicodedata.normalize("NFKD", value)
    return " ".join(re.findall("[A-Z0-9]+", text.encode("ascii", "ignore").decode().upper()))


def single(payload, siren):
    need(payload["total_results"] == payload["total_pages"] == payload["page"] == 1 and
         len(payload["results"]) == 1, "one exact selector result required")
    unit = payload["results"][0]
    need(unit["siren"] == siren and unit["statut_diffusion"] == "O", "wrong public legal unit")
    return unit


def exactest(est, siret, municipality, established):
    need(est["siret"] == siret and est["est_siege"] is True and est["statut_diffusion_etablissement"] == "O",
         "wrong public registered-seat key or type")
    need(est["libelle_commune"] == municipality and est["date_creation"] == established and
         date.fromisoformat(established).isoformat() == established, "unexpected seat municipality or date")
    need(isinstance(est["adresse"], str) and bool(est["adresse"].strip()), "missing registered address comparator")
    return est


def project_fr(spec, roster_row, legal, selected):
    ordinal, siren, siret, label, created, established, municipality, expected_address = spec
    need(roster_row["id"] == tag(ordinal) and roster_row["country"] == "FR" and
         roster_row["evidence_class"] == "official_site", "wrong French discovery lead")
    need(re.fullmatch(r"[0-9]{9}", siren) and re.fullmatch(r"[0-9]{14}", siret) and siret.startswith(siren),
         "invalid corporate vs establishment namespace")
    root, subject = single(legal, siren), single(selected, siren)
    for unit in (root, subject):
        need(unit["nom_raison_sociale"] == label and unit["date_creation"] == created and
             date.fromisoformat(created).isoformat() == created, "wrong filed unit name or date")
    hits = subject["matching_etablissements"]
    need(len(hits) == 1, "do not select outer seat or neighboring establishment")
    seat = exactest(hits[0], siret, municipality, established)
    need(plain(exactest(root["siege"], siret, municipality, established)["adresse"]) == plain(seat["adresse"]),
         "unit and establishment selectors disagree")
    need(plain(exactest(subject["siege"], siret, municipality, established)["adresse"]) == plain(seat["adresse"]),
         "establishment selector disagrees with its seat summary")
    name_equal = plain(roster_row["name"]) == plain(label)
    address_equal = plain(roster_row["address"]) == plain(seat["adresse"])
    need(name_equal and address_equal is expected_address, "unexpected discovery name/address agreement")
    return {
        "observationId": "fr-sirene:siret:" + siret, "grain": "registered_establishment_label",
        "evidenceJurisdiction": "FR", "legalUnitKey": {"namespace": "fr-sirene:siren", "value": siren},
        "recordKey": {"namespace": "fr-sirene:siret", "value": siret},
        "nameAsFiled": label, "registeredTypeAsFiled": "registered_seat", "registeredMunicipalityAsFiled": municipality,
        "dateFields": {"legalUnitCreationAsFiled": created, "establishmentCreationAsFiled": established,
                       "capturedOnUtc": "2026-12-02"},
        "provenance": "fr_new_exact_selectors",
        "sources": [{"exactKey": k, "url": API+k, "bytes": PINS[k][0], "sha256": PINS[k][1], "locator": loc}
                    for k, loc in [(siren, "results[siren].siege"), (siret, "results[siren].matching_etablissements[siret]")]],
    }, address_equal


def full_fr(originals, rows, base):
    out, links = [], {}
    prior = {r["siret"] for r in base["fr1"]["establishments"]} | {
        r["observation"]["siret"] for r in base["fr2"]["records"]}
    for item in NEW:
        ordinal, siren, siret, *_ = item
        need(siret not in prior and siren != base["fr1"]["legalUnit"]["siren"], "already-known SIRET or legal unit")
        args = []
        for key in (siren, siret):
            n, h = PINS[key]
            raw = checked_raw(originals/(key+".json"), h, key)
            need(len(raw) == n, "wrong exact source length")
            args.append(decode(raw))
        row, same = project_fr(item, rows[ordinal-1], *args)
        out.append(row)
        links[ordinal] = (row["observationId"], same)
    return out, links


def baseline(base, rows):
    observations, links = [], {}
    def add(kind, namespace, key, juris, name, dates, pin, grain_id=None, **overlays):
        i = namespace+":"+key+(":"+grain_id if grain_id else "")
        observations.append({
            "observationId": i, "grain": kind, "recordKey": {"namespace": namespace, "value": key},
            "evidenceJurisdiction": juris, "nameAsFiled": name, "dateFields": dates, "provenance": pin, **overlays,
        })
        return i

    fda = base["fda"]["projection"]
    feis = {r["fei"]: int(r["id"][-3:]) for r in rows if r["evidence_class"] == "seed"}
    need(len(feis) == 9 and set(fda["unresolved_feis"]) == {rows[3]["fei"], rows[6]["fei"]},
         "FDA seed key universe changed")
    for record in fda["rows"]:
        key = record["fei"]
        need(key in feis and record["address_type_as_filed"] == "F" and feis[key] not in links,
             "FDA row lacks exact seed-key match or facility type")
        i = add("regulator_filed_address_label", "us-fda:fei", key, "US", record["establishment_name_as_filed"],
                {"memberPackagedOnUnzoned": "2026-11-30",
                 "registrationExpiryYearAsFiled": record["registration_expiry_year_as_filed"]},
                "fda", addressCountryAsFiled=record["country"],
                locator={"member": base["fda"]["primary"]["member"],
                         "logicalRecordIncludingHeader": record["logical_record_including_header"]},
                separateRegistrationNumberAsFiled=record["registration_number"])
        links[feis[key]] = {"disposition": "supported_at_administrative_grain", "basis": "exact_fei",
                            "observationRefs": [i], "joins": "identifier_only"}
    need(len(links) == fda["admitted_distinct_feis"] == 7 and set(feis) - {o["recordKey"]["value"] for o in observations}
         == set(fda["unresolved_feis"]), "FDA exact cohort accounting changed")
    hist = base["ie-refusal"]["observation"]
    need(hist["fei"] == rows[6]["fei"] and hist["fei"] != rows[8]["fei"], "historical refusal must remain separate")
    links[7] = {"disposition": "historical_or_context_only", "basis": CONTEXT[7][0],
                "observationRefs": [add("historical_refusal_manufacturer_address_label", "us-fda:fei", hist["fei"],
                                        "US", hist["name"], {"refusalRecordedOn": hist["date"]}, "ie-refusal", "refusal",
                                        locator={"existingClaimId": hist["id"], "logicalDataRecord": hist["dataRecord"]})]}
    fr = base["fr1"]
    for record in fr["establishments"]:
        add("registered_establishment_label", "fr-sirene:siret", record["siret"], "FR", fr["legalUnit"]["legalName"],
            {"establishmentCreationAsFiled": record["registryCreationDate"], "capturedOnUtc": "2026-12-02"},
            "fr1", legalUnitKey={"namespace": "fr-sirene:siren", "value": record["siren"]},
            registeredMunicipalityAsFiled=record["registryMunicipalityLabel"], registeredTypeAsFiled=record["registryType"],
            locator={"exactSiretSelector": record["siret"]})
    for position, wrapped in zip((17,15), base["fr2"]["records"], strict=True):
        record=wrapped["observation"]
        need((position==17)==(record["registryType"]=="registered_seat"),"earlier French context scope changed")
        i = add("registered_establishment_label", "fr-sirene:siret", record["siret"], "FR", record["legalNameAsFiled"],
                {"establishmentCreationAsFiled": record["registryCreationDate"], "capturedOnUtc": "2026-12-02"},
                "fr2", legalUnitKey={"namespace": "fr-sirene:siren", "value": record["siren"]},
                registeredMunicipalityAsFiled=record["registryMunicipalityAsFiled"],
                registeredTypeAsFiled=record["registryType"], locator={"exactSiretSelector": record["siret"]})
        links[position] = {"disposition":"historical_or_context_only","basis":CONTEXT[position][0],"observationRefs":[i]}

    uk = base["gb"]["companyOverview"]
    need(plain(rows[39]["name"]) == plain(uk["registeredNameAsDisplayed"]), "UK name-only support changed")
    i = add("legal_company_registration", "gb-companies-house:number", uk["companyNumber"], "GB",
            uk["registeredNameAsDisplayed"], {"incorporationAsFiled": uk["incorporationDate"]}, "gb",
            locator={"certificatePhysicalPage": base["gb"]["incorporationCertificate"]["physicalPage"]})
    links[40] = {"disposition":"historical_or_context_only","basis":CONTEXT[40][0],"observationRefs":[i]}

    es = base["es"]["historicalObservation"]
    notices = base["es"]["gazetteNotices"]
    need(len(notices)==2 and notices[0]["noticeNumber"]==es["correctionOf"]["noticeNumber"], "Spanish notice pairing changed")
    i = add("historical_registered_office_correction", "es-barcelona-registry:sheet", es["registrySheetAsFiled"], "ES",
            es["legalNameAsFiled"], {"recordedAndPublishedAsFiled": [
              {k: n[k] for k in ("noticeNumber","recordedOn","publishedOn")} for n in notices]}, "es",
            locator={"correctedNotice": notices[0]["noticeNumber"],"correctionNotice": notices[1]["noticeNumber"]})
    links[36] = {"disposition":"historical_or_context_only","basis":CONTEXT[36][0],"observationRefs":[i]}

    ie = base["ie"]["projection"]["gazetteNameRegistration"]
    ireland = add("historical_legal_name_registration", "ie-cro:company", ie["companyNumberAsShown"], "IE",
                  ie["newNameAsShown"], {"registeredNameChangeAsFiled": ie["nameChangeRegisteredOn"],
                                        "gazettePublishedOn": ie["gazetteIssueDate"]}, "ie",
                  previousNameAsFiled=ie["previousNameAsShown"],locator={"gazettePage":ie["physicalPage"],"rowOnSide":ie["rowOnSide"]})
    for ordinal in (7,9):
        links[ordinal]["administrativeContextRefs"] = [ireland]
    return observations, links


def build(roster, originals):
    rows = legacy_rows(roster)
    base = {k: decode(checked_raw(LANES/p, h, k)) for k,(p,h) in BASE.items()}
    old, links = baseline(base, rows)
    fresh, fr_links = full_fr(originals, rows, base)
    for ordinal, (ref, same) in fr_links.items():
        links[ordinal] = {"disposition": "supported_at_administrative_grain" if same else "historical_or_context_only",
                          "basis": "exact_siret_and_independent_registered_label_agrees" if same else CONTEXT[ordinal][0],
                          "observationRefs": [ref],
                          "joins": "administrative_label_only" if same else "no_address_bridge"}
    ledger = []
    for i, r in enumerate(rows, 1):
        item = {"candidateId": r["id"], "ordinal": i, "inventoryCountry": r["country"],
                "inventoryEvidenceClass": r["evidence_class"]}
        if i in links:
            item.update(links[i])
        elif i in HOLDS:
            item.update(disposition="held_or_unavailable", basis=HOLDS[i][0])
        elif i in CONTEXT:
            item.update(disposition="historical_or_context_only", basis=CONTEXT[i][0])
        else:
            item.update(disposition="not_admitted", basis="frozen_discovery_label_without_exact_public_admission")
        if i in HOLDS or i in CONTEXT:
            item["nextCriterion"]=(HOLDS.get(i) or CONTEXT[i])[1]
        elif item["disposition"]=="not_admitted":
            item["nextCriterion"]="Exact reusable primary administrative key and dated original; no inferred operations."
        if i in HOLD_REFS:
            item["priorScopeRef"]=HOLD_REFS[i]
        if i in EXTRA_CONTEXT:
            item["issuerContextRef"]=EXTRA_CONTEXT[i]
        if i==27:
            # The separate issuer statements do not verify the government registry or continuity.
            item["separateIssuerContextProvenance"]="ca"
        ledger.append(item)
    observations = old + fresh
    ids = [x["observationId"] for x in observations]
    need(len(ids) == len(set(ids)), "duplicate administrative observation key")
    need(all(ref in ids for r in ledger for field in ("observationRefs","administrativeContextRefs")
             for ref in r.get(field,[])), "orphan source relationship")
    counts = Counter(r["disposition"] for r in ledger)
    return {
        "schema": "organization-facility-administrative-eligibility-v1",
        "frozenDiscovery": {"repository": "jhennessy-pharm3r/ImportDemo","commit":ROSTER_COMMIT,
                            "path":ROSTER_PATH,"sha256":ROSTER_SHA},
        "coverage": {"rosterRows":len(ledger),"rosterCountries":len({r["inventoryCountry"] for r in ledger}),
                     "rosterDispositionCounts":dict(sorted(counts.items())),
                     "distinctPriorAdministrativeObservations":len(old),"newAdministrativeObservations":len(fresh),
                     "newOriginalSelections":len(PINS),"confirmedPhysicalSites":0,
                     "qualifiedCoordinatePoints":0,"admittedExternalPartners":0,"runtimeRecordsAdded":0},
        "provenanceCatalog": {**{k:{"receipt":"lanes/"+p, "sha256":h} for k,(p,h) in BASE.items()},
                              "fr_new_exact_selectors":FR_PROVENANCE},
        "observations": observations, "candidateDispositions": ledger,
        "nonJoinGuards":[{"candidateIds":[tag(i) for i in group],"reason":reason} for group,reason in COLLISIONS],
        "limits": [
            "Counts are disposition and observation counts, never legal entity or physical footprint size.",
            "A roster link means exact identifier or corroborated administrative label only. Context is not an identity bridge.",
            "FDA filed address countries are distinct from evidence jurisdiction. SIRET, SIREN, FEI and registry numbers are disjoint identifier namespaces.",
            "No corporate continuity, operation, coordinates, ownership, partner, trade, authorisation or current status inferred.",
            "External partner requires positive independent-control evidence and a precise dated relationship; neither follows from registry identity.",
            "No unreviewed roster FEI/name/street/role, municipality from seeds, raw government file, technical or personal fields are emitted.",
        ],
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--upstream-checkout",type=Path,required=True)
    p.add_argument("--originals",type=Path,required=True)
    a=p.parse_args()
    try:
        raw = subprocess.check_output(["git","-C",str(a.upstream_checkout),"show",ROSTER_COMMIT+":"+ROSTER_PATH])
        print(json.dumps(build(raw,a.originals),ensure_ascii=False,indent=2))
    except (OSError,TypeError,KeyError,ValueError,IndexError,subprocess.CalledProcessError) as e:
        p.exit(1,f"Replay refused: {e}\n")


if __name__=="__main__":
    main()
