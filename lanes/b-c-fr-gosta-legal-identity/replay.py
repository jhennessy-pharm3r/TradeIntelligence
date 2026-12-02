"""Exact retained-original replay for narrow French legal identity observations (offline)."""
import argparse
import hashlib
import html
import json
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def one(rows, count, reason):
    require(count == len(rows) == 1, reason)
    return rows[0]


def registry(body, siren):
    d = json.loads(body)
    row = one(d["results"], d["total_results"], "not one exact registry result")
    require(row["siren"] == siren, "wrong SIREN")
    return row


def notice(body, id_, siren):
    d = json.loads(body)
    r = one(d["results"], d["total_count"], "not one exact DILA notice")
    require(r["id"] == id_ and set(r["registre"]) == {siren, " ".join(siren[i:i+3] for i in (0, 3, 6))},
            "wrong official notice or entity selector")
    party = json.loads(r["listepersonnes"])["personne"]
    if isinstance(party, list):
        party = one(party, len(party), "multiple entities in notice")
    ident = party["numeroImmatriculation"]
    require(ident["numeroIdentification"].replace(" ", "") == siren, "notice person SIREN mismatch")
    address = party["adresseSiegeSocial"]
    out = {"id": r["id"], "issue": str(r["parution"]), "number": r["numeroannonce"],
           "publicationDate": r["dateparution"], "siren": siren, "name": party["denomination"],
           "register": ident["nomGreffeImmat"],
           "seat": {label: address[field] for label, field in (
               ("number", "numeroVoie"), ("streetType", "typeVoie"), ("street", "nomVoie"),
               ("postCode", "codePostal"), ("city", "ville"))}}
    if id_ == "B202302482843":
        require(r["familleavis_lib"] == "Radiations" and json.loads(r["radiationaurcs"])["commentaire"] == "Radiation",
                "same-name control is not a deregistration notice")
    if id_ == "A202602263205":
        act = json.loads(r["acte"])
        t = act["immatriculation"]
        require(t["categorieImmatriculation"] ==
                "Immatriculation d'une personne morale suite à transfert de son siège social",
                "effect label is not a registered-seat transfer")
        out.update(registeredSeatTransferEffective=t["dateEffet"],
                   originalRegistrationField=act["dateImmatriculation"], originalActivityField=act["dateCommencementActivite"])
    return out


def rne_metadata(raw):
    text = raw.decode("utf-8")
    plain = " ".join(html.unescape(re.sub("<[^>]+>", " ", text)).split())
    require("GOSTA - SIREN 401 011 168" in plain, "wrong RNE identity or inaccessible page")
    for anchor in (
        "Date début d’activité 28/10/2026 Siret 40101116800036",
        "Cet établissement a été fermé le 28/10/2026 Type d'établissement Siège et principal fermé Siret 40101116800028",
        "Date de mise à jour de l'entreprise (aucun autre évènement depuis cette date) : 18/11/2026",
    ):
        require(anchor in plain, "RNE portal field changed")
    m = re.search(r"var documentsList = (\{.*\});", text)
    require(m is not None, "no filed-act index")
    act_map = json.loads(m.group(1))["actes"]
    act_entries = [{"id": k, "type": v["type"]} for k, v in act_map.items() if v.get("date") == "02/11/2026"]
    require(len(act_entries) == 3 and all(act_map[x["id"]]["format"] == "pdf" for x in act_entries),
            "unexpected RNE act index extent")
    return {"siren": "401011168", "oldSeatSiret": "40101116800028", "oldSeatClosed": "2026-10-28",
            "newSeatSiret": "40101116800036", "newSeatStart": "2026-10-28", "profileUpdate": "2026-11-18",
            "metadataDepositDate": "2026-11-02", "actEntries": act_entries}


def extract(read):
    active = registry(read("search-401011168"), "401011168")
    seat = active["siege"]
    old = registry(read("search-850331356"), "850331356")
    other = registry(read("search-989844345"), "989844345")
    earlier = notice(read("B202501402276"), "B202501402276", "401011168")
    later = notice(read("A202602263205"), "A202602263205", "401011168")
    dereg = notice(read("B202302482843"), "B202302482843", "850331356")
    holding = notice(read("A202600924207"), "A202600924207", "989844345")
    meta = rne_metadata(read("inpi-entry"))
    require(active["nom_raison_sociale"] == later["name"] and active["siren"] == earlier["siren"] == later["siren"]
            and old["nom_raison_sociale"] == dereg["name"] == active["nom_raison_sociale"]
            and other["nom_raison_sociale"].upper() == holding["name"].upper()
            and len({active["siren"], old["siren"], other["siren"]}) == 3, "cross-entity collision")
    require(meta["newSeatSiret"] == seat["siret"] and meta["newSeatStart"] == seat["date_creation"] ==
            later["registeredSeatTransferEffective"] and earlier["name"] != later["name"], "seat or name chronology mismatch")
    return {
        "currentRegister": {"siren": active["siren"], "name": active["nom_raison_sociale"],
            "administrativeStatus": active["etat_administratif"], "registerCreation": active["date_creation"],
            "registeredSeat": {"siret": seat["siret"], "address": seat["adresse"], "registerCreation": seat["date_creation"]}},
        "formerNotice": earlier, "laterNotice": later, "rnePortal": meta,
        "sameNameControl": {"siren": old["siren"], "name": old["nom_raison_sociale"],
            "administrativeStatus": old["etat_administratif"], "registerClosure": old["date_fermeture"],
            "deregistrationNotice": dereg["id"], "noticeDate": dereg["publicationDate"]},
        "holdingControl": {"siren": other["siren"], "name": other["nom_raison_sociale"],
            "administrativeStatus": other["etat_administratif"], "currentRegisterSeatSiret": other["siege"]["siret"],
            "notice": holding["id"], "noticeDate": holding["publicationDate"]},
        "dateBoundaries": {"decisionAdoptionDate": None, "documentSignatureDate": None, "legalNameEffectiveDate": None,
            "officeTransferEffectiveNotName": later["registeredSeatTransferEffective"],
            "portalMetadataDepositNotDocumentDate": meta["metadataDepositDate"], "publicNoticeDate": later["publicationDate"]}
    }


def validate_receipt(cache, expected):
    def read(key):
        raw = (cache / key).read_bytes()
        p = expected["sources"][key]
        require(len(raw) == p["bytes"] and hashlib.sha256(raw).hexdigest() == p["sha256"],
                "retained original bytes differ: " + key)
        return raw
    observations = extract(read)
    require(observations == expected["observations"], "bounded observations changed")
    require(all(x["httpStatus"] == 500 and x["originalBytesAdmitted"] is False for x in expected["documentAccess"])
            and {x["id"] for x in expected["documentAccess"]} == {x["id"] for x in observations["rnePortal"]["actEntries"]},
            "unverified deed did not remain held")
    return observations


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--cache", type=Path, required=True, help="Retained originals, named by receipt key; no network")
    args = cli.parse_args()
    expected = json.loads((HERE / "receipt.json").read_text())
    print(json.dumps(validate_receipt(args.cache, expected), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
