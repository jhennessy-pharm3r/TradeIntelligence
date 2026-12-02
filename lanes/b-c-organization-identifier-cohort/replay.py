"""Offline-only, fail-closed replay of a fixed public Organization source cohort."""
from hashlib import sha256
from html.parser import HTMLParser
import argparse
import json
from pathlib import Path
import re
import unicodedata

LANE = Path(__file__).resolve().parent
BR21 = "brazil-dodf-2021.html"
BR23 = "brazil-official-gazette.html"
CH_NAME = "swiss-zefix.json"
CH_IDS = "swiss-zefix-ids.json"
CH_URI = "https://register.ld.admin.ch/zefix/company/1030571"


def need(valid, label):
    if not valid:
        raise ValueError(label)


def digest(raw):
    return sha256(raw).hexdigest()


def json_strict(raw):
    def pairs(items):
        result = {}
        for key, value in items:
            need(key not in result, f"duplicate JSON key: {key}")
            result[key] = value
        return result
    return json.loads(raw, object_pairs_hook=pairs)


class Visible(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.excluded = False

    def handle_starttag(self, tag, attrs):
        if tag in {"script", "style"}:
            self.excluded = True

    def handle_endtag(self, tag):
        if tag in {"script", "style"}:
            self.excluded = False

    def handle_data(self, data):
        if not self.excluded:
            self.parts.append(data)


def visible(raw):
    parser = Visible()
    parser.feed(raw.decode("utf-8-sig", errors="strict"))
    parser.close()
    return " ".join(" ".join(parser.parts).replace("\xad", "").split())


def cnpj_ok(label):
    if re.fullmatch(r"\d\d\.\d{3}\.\d{3}/\d{4}-\d\d", label) is None:
        return False
    digits = [int(x) for x in label if x.isdigit()]
    for idx in (12, 13):
        weights = (range(idx - 7, 1, -1), range(9, 1, -1))
        remainder = sum(a * b for a, b in zip(digits[:idx], (*weights[0], *weights[1]))) % 11
        if digits[idx] != (0 if remainder < 2 else 11 - remainder):
            return False
    return len(set(digits)) > 1


def brazil(raw, vintage):
    configs = {
        "2021": {
            "leadId": "STAGO-026", "issue": "27", "printedPage": 53,
            "publicationDate": "2021-02-09", "publicationLabel": "09 DE FEVEREIRO DE 2021",
            "heading": "RESULTADO DE JULGAMENTO FINAL DO PREGÃO ELETRÔNICO Nº 43/2020 - UASG 926334",
            "process": "00063-00001373/2019-18",
            "nameAsPublished": "STAGO BRASIL COMERCIO, IMPORTAÇÃO E EXPORTAÇÃO DE PRODUTOS",
            "cnpjAsPublished": "22.260.124/0002-20",
        },
        "2023": {
            "leadId": "STAGO-026", "issue": "75", "printedPage": 54,
            "publicationDate": "2023-04-20", "publicationLabel": "20 DE ABRIL DE 2023",
            "heading": "EXTRATO DO SEXTO TERMO ADITIVO AO CONTRATO Nº 04/2021",
            "process": "00063-00000960/2021-12",
            "nameAsPublished": "STAGO BRASIL COMÉRCIO, IMPORTAÇÃO E EXPORTAÇÃO DE PRODUTOS DE DIAGNÓSTICOS LTDA.",
            "cnpjAsPublished": "22.260.124/0001-49",
            "amendmentSignatureDateAsReported": "2023-04-18",
        },
    }
    facts = configs[vintage]
    body = visible(raw)
    marker = f"PÁGINA {facts['printedPage']} Diário Oficial do Distrito Federal Nº {facts['issue']},"
    need(body.count(marker) == 1, "printed page or issue")
    section = re.split(r"PÁGINA \d+ Diário Oficial", body.split(marker)[1], maxsplit=1)[0]
    need(facts["publicationLabel"] in section[:100], "gazette publication")
    need(section.count(facts["heading"]) == 1, "notice heading")
    window = section.split(facts["heading"])[1][:1400]
    need(facts["process"] in window, "neighboring process")
    expected = facts["nameAsPublished"]
    key = facts["cnpjAsPublished"]
    join = ", CNPJ" if vintage == "2021" else " CNPJ"
    need(bool(re.search(re.escape(expected + join) + r"\s+n?[º°.]?\s*" + re.escape(key), window, re.I)),
         "name and CNPJ outside exact notice")
    need(cnpj_ok(key), "CNPJ checksum")
    if vintage == "2023":
        # It must be the signature of this amendment, not an adjacent notice.
        addendum = window.split("EXTRATO DO PRIMEIRO TERMO ADITIVO")[0]
        need("Assinam em, 18 de abril de 2023" in addendum, "amendment date")
    return {key: value for key, value in facts.items() if key != "publicationLabel"}


def binding(row, key, kind="literal"):
    val = row.get(key, {})
    need(val.get("type") == kind and isinstance(val.get("value"), str), f"SPARQL {key}")
    return val["value"]


def swiss(name_raw, ids_raw):
    matches = json_strict(name_raw)["results"]["bindings"]
    need(len(matches) == 1, "one exact name/domicile SPARQL result")
    name_row = matches[0]
    need(binding(name_row, "company", "uri") == CH_URI, "wrong Zefix resource")
    name, town, locality, code = [binding(name_row, f) for f in ("name", "municipality", "locality", "postcode")]
    need((name, town, locality, code) == ("Stago CH SA", "Opfikon", "Glattbrugg", "8152"), "Swiss domicile grain")
    rows = json_strict(ids_raw)["results"]["bindings"]
    need(len(rows) == 3, "expected exactly three Swiss ID namespaces")
    expected = {
        f"{CH_URI}/CHID/CH66022310119": ("CHID", "CH66022310119"),
        f"{CH_URI}/EHRAID": ("EHRAID", "1030571"),
        f"{CH_URI}/UID/CHE220463002": ("UID", "CHE220463002"),
    }
    identities = {}
    for row in rows:
        node = binding(row, "idnode", "uri")
        need(node in expected, "ID node belongs to different legal unit")
        ns, identifier = expected[node]
        need(ns not in identities and binding(row, "id") == identifier, "duplicate or mismatched identifier")
        need(binding(row, "locality") == locality and binding(row, "postcode") == code, "registry domicile mismatch")
        need(unicodedata.normalize("NFC", binding(row, "street")) == "Sägereistrasse 20",
             "directory correspondence check; street is not projected")
        identities[ns] = identifier
    return {
        "leadId": "STAGO-037",
        "registryLegalUnit": CH_URI,
        "nameAsPublished": name,
        "registeredDomicileMunicipality": town,
        "registeredDomicilePostalLocality": locality,
        "registeredDomicilePostcode": code,
        "identifiers": identities,
        "registryEffectiveDate": None,
    }


def verify(root, roster, receipt):
    need(digest(roster) == receipt["frozenRoster"]["sha256"], "wrong frozen roster bytes")
    leads = {row["id"]: row for row in json_strict(roster)["facilities"]}
    need(len(leads) == receipt["coverage"]["frozenRosterRows"] == 41, "roster count drift")
    for lead, country, name in (("STAGO-024", "AU", "Diagnostica Stago Australia Pty Ltd"),
                                ("STAGO-026", "BR", "Stago Brasil"),
                                ("STAGO-037", "CH", "Stago CH S.A.")):
        row = leads[lead]
        need((row["country"], row["name"], row["evidence_class"]) == (country, name, "official_site"),
             "roster candidate changed")
    need(set(receipt["originals"]) == {BR21, BR23, CH_NAME, CH_IDS}, "original cohort drift")
    for name, metadata in receipt["queryFiles"].items():
        need(digest((LANE / name).read_bytes()) == metadata, f"query drift: {name}")
    raw = {}
    for name, metadata in receipt["originals"].items():
        raw[name] = (root / name).read_bytes()
        need(len(raw[name]) == metadata["bytes"] and digest(raw[name]) == metadata["sha256"], f"original drift: {name}")
    br = [brazil(raw[BR21], "2021"), brazil(raw[BR23], "2023")]
    digits = [ref["cnpjAsPublished"] for ref in br]
    need(digits[0][:10] == digits[1][:10] and digits[0][11:15] != digits[1][11:15], "distinct same-root CNPJ keys")
    ch = swiss(raw[CH_NAME], raw[CH_IDS])
    need(receipt["observations"] == {"brazil": br, "switzerland": ch}, "projection mismatch")
    return receipt["coverage"]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("originals", type=Path)
    parser.add_argument("frozen_roster", type=Path)
    args = parser.parse_args()
    print(json.dumps(verify(args.originals, args.frozen_roster.read_bytes(),
                            json_strict((LANE / "receipt.json").read_bytes())), sort_keys=True))
