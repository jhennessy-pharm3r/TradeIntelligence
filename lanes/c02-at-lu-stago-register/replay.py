"""Offline only. Compare narrow corporate facts; never write original bodies."""
import argparse
from datetime import datetime
import hashlib
import html
import json
from pathlib import Path
import re
import subprocess
import unicodedata

EVI = "https://www.evi.gv.at"
GLEIF = "https://api.gleif.org/api/v1/lei-records"
LEI = "213800BDV5XSCZ6DU571"
RCS = "B199193"
FN = "365418f"
HOLDING_SIREN = "808514277"
FR_HELD_URL = "https://recherche-entreprises.api.gouv.fr/search?q=808514277&per_page=10"
AT_NAME = "Stago Österreich GmbH"
LU_GAZETTE_NAME = "Diagnostica Stago Luxembourg S.à r.l."
HOLDING_NAME = "Holding Groupe Diagnostic S.A.S."
# Exact selected body bytes, not page render or a current all-register snapshot.
PINS = (
    ("austria_evi.html", EVI + "/f/" + FN, 90531, "3fa74b5ac329e9d51d18b4d8c0844962329693db10e0e95172419a37a27b332d", "2026-12-04T14:39:38Z"),
    ("austria_evi_terms.html", EVI + "/agb", 70272, "fbfef180671b5a26f644294944c76843d3d18979e67e47834a175d5947d0cc67", "2026-12-04T14:39:41Z"),
    ("gleif_lux_exact.json", GLEIF + "/" + LEI, 2635, "372da7e7ae2cf2e77aed22ba7f150bf9bce089f3bdddc4a3cd651d0cff60db7f", "2026-12-04T14:39:44Z"),
    ("gleif_lux_reverse.json", GLEIF + "?filter%5Bentity.registeredAs%5D=B199193&page%5Bsize%5D=15", 2995, "b80e133d6c20bcbca10cee012d5437a376f0adc7d0a0d770b0b75a076423b07b", "2026-12-04T14:39:46Z"),
    ("lux_gazette.pdf", "https://memorialc.public.lu/memorial/2015/C/Pdf/c268701A.pdf", 629649, "23711a643f687f71cd318aa1d9244e84a6bfff5b59a52d6aeb95c151599cfe7a", "2026-12-04T14:39:50Z"),
    ("gleif_lux_name.json", GLEIF + "?filter%5Bentity.legalName%5D=DIAGNOSTICA+STAGO+LUXEMBOURG+S.%C3%80+R.L.&page%5Bsize%5D=15", 3059, "e329dee940d14f49265deb2a7c2258d9230afc55c1821e963a423b2ba6b689ad", "2026-12-04T14:41:02Z"),
)


def require(condition, label):
    if not condition:
        raise ValueError(label)


def one(items, label):
    require(len(items) == 1, label)
    return items[0]


def normalize_name(name):
    # Reconciles only the observed one-character French accent difference and
    # capitalization. Punctuation and every name token remain part of the key.
    return "".join(c for c in unicodedata.normalize("NFD", name.casefold()) if not unicodedata.combining(c))


def untag(body):
    return " ".join(html.unescape(re.sub(r"<[^>]*>", " ", body)).split())


def section(source, key):
    return one(re.findall(r'<section\b[^>]*\bid="' + key + r'"[^>]*>(.*?)</section>', source, re.S), key)


def austria(source):
    view = one(re.findall(r'<main\b[^>]*\bid="mainContent"[^>]*>(.*?)</main>', source, re.S), "EVI main")
    name = untag(one(re.findall(r"<h1\b[^>]*>(.*?)</h1>", view, re.S), "EVI name"))
    require(name == AT_NAME, "EVI exact entity")
    org = section(view, "organisationsdaten")
    entries = [(untag(k), untag(v)) for k, v in re.findall(r"<dt\b[^>]*>(.*?)</dt>\s*<dd\b[^>]*>(.*?)</dd>", org, re.S)]
    def fact(label):
        return one([v for k, v in entries if k == label], label)
    require(fact("Firmenbuchnummer") == FN, "EVI exact FN")
    require(fact("Status") == "Eingetragen" and fact("Rechtsform") == "Gesellschaft mit beschränkter Haftung", "EVI as-filed status/form")
    registered = datetime.strptime(fact("Eintragungsdatum"), "%d.%m.%Y").date().isoformat()
    require(registered == "2011-07-20", "EVI entity entry date")
    persons = section(view, "personen")
    shareholders = one([x for x in re.findall(r"<details\b[^>]*>(.*?)</details>", persons, re.S)
                        if re.search(r"<h3\b[^>]*>Gesellschafter/in</h3>", x)], "EVI shareholder role")
    seen = re.findall(r"<li\b[^>]*>(.*?)</li>", shareholders, re.S)
    paragraphs = re.findall(r"<p\b[^>]*>(.*?)</p>", one(seen, "EVI one shareholder row"), re.S)
    require(len(paragraphs) >= 2, "EVI shareholder entry fields")
    recorded_name, date_label = map(untag, paragraphs[:2])
    require(recorded_name == "Diagnostica Stago Luxembourg S.á r.l.", "EVI exact filed corporate name")
    m = re.fullmatch(r"Eingetragen am (\d{2}\.\d{2}\.\d{4})", date_label)
    require(m is not None, "EVI shareholder date label")
    role_date = datetime.strptime(m.group(1), "%d.%m.%Y").date().isoformat()
    require(role_date == "2016-02-03", "EVI shareholder registry date")
    return {
        "entity": {"legalName": name, "registry": "AT Firmenbuch", "id": FN, "entityEntryDate": registered, "statusAsShown": fact("Status")},
        "relationship": {"recordedName": recorded_name, "roleAsShown": "Gesellschafter/in", "roleEntryDate": role_date,
                         "sourceRows": len(seen), "displayState": "source-only; EVI factual metadata review before client display"},
    }


def gleif(literal, reverse, by_name):
    records = []
    for page, selector in [(literal, "lei"), (reverse, "registeredAs"), (by_name, "legalName")]:
        data = page["data"]
        if selector != "lei":
            pagination = page["meta"]["pagination"]
            require(pagination["total"] == pagination["lastPage"] == 1 and pagination["currentPage"] == 1, "GLEIF single exact reverse")
            data = one(data, "GLEIF reverse data")
        require(data["id"] == LEI and data["attributes"]["lei"] == LEI, "GLEIF exact LEI")
        attributes = data["attributes"]
        e, r = attributes["entity"], attributes["registration"]
        require(e["registeredAs"] == RCS and e["registeredAt"]["id"] == "RA000432" and e["jurisdiction"] == "LU", "GLEIF Luxembourg registered key")
        require(normalize_name(e["legalName"]["name"]) == normalize_name(LU_GAZETTE_NAME), "GLEIF legal name")
        records.append({
            "legalName": e["legalName"]["name"], "lei": LEI, "registry": "LU RCS", "authorityId": e["registeredAt"]["id"],
            "id": RCS, "creationDateAsShown": e["creationDate"][:10], "entityStatusAsShown": e["status"], "leiStatusAsShown": r["status"],
            "goldenCopyPublishedUtc": page["meta"]["goldenCopy"]["publishDate"],
        })
    require(records[0] == records[1] == records[2], "GLEIF selector projection differences")
    return records[0]


def gazette(read_page):
    def must(p, proof):
        text = read_page(p)
        require(re.search(proof, text, re.M), "Gazette fixed locator missing on PDF page " + str(p))
    must(1, r"1er octobre 2015[\s\S]{0,80}C — N° 2687|C — N° 2687[\s\S]{0,80}1er octobre 2015")
    must(31, r"^128959\s+[\s\S]*Diagnostica Stago Luxembourg S\.à r\.l\., Société à responsabilité limitée\.[\s\S]*R\.C\.S\. Luxembourg B 199\.193\.[\s\S]*In the year two thousand and fifteen, on the twenty-fourth of July")
    must(34, r"^128962\s+[\s\S]*Subscriber\s+Shares\s+Holding Groupe Diagnostic S\.A\.S\..*\nTotal")
    must(35, r"^128963\s+[\s\S]*Holding Groupe Diagnostic S\.A\.S\.[\s\S]{0,240}Nanterre sous le numéro\s+808 514 277")
    must(39, r"^128967\s+[\s\S]*\(150148664\) Déposé au registre de commerce et des sociétés de Luxembourg, le 11 août 2015\.")
    return {
        "entityNameAsShown": LU_GAZETTE_NAME, "registry": "LU RCS", "id": RCS,
        "deedDate": "2015-07-24", "filedDate": "2015-08-11", "gazetteIssueDate": "2015-10-01", "gazetteIssue": "Mémorial C 2687",
        "filingLocator": "150148664", "pdfPages": [31, 34, 35, 39],
        "foundingSubscriber": {"legalNameAsShown": HOLDING_NAME, "roleAsShown": "Subscriber", "registry": "FR RCS", "siren": HOLDING_SIREN,
                              "scope": "incorporation deed only; no present shareholder claim"},
    }


def replay(folder):
    bodies = {}
    pins = []
    for name, url, size, sha, utc in PINS:
        raw = (folder / name).read_bytes()
        require(len(raw) == size and hashlib.sha256(raw).hexdigest() == sha, "publisher byte drift: " + name)
        bodies[name] = raw
        pins.append({"file": name, "url": url, "bytes": size, "sha256": sha, "capturedUtc": utc})
    require("Bedingungen für Veröffentlichungen" in bodies["austria_evi_terms.html"].decode(), "EVI publication terms heading")
    a = austria(bodies["austria_evi.html"].decode())
    g = gleif(*(json.loads(bodies[n]) for n in ("gleif_lux_exact.json", "gleif_lux_reverse.json", "gleif_lux_name.json")))
    def page(i):
        return subprocess.run(["pdftotext", "-f", str(i), "-l", str(i), "-enc", "UTF-8", "-", "-"],
                              input=bodies["lux_gazette.pdf"], capture_output=True, check=True).stdout.decode()
    l = gazette(page)
    require(g["id"] == l["id"] and normalize_name(a["relationship"]["recordedName"]) == normalize_name(g["legalName"]), "exact Luxembourg comparator")
    return {
        "schemaVersion": 1, "lane": "C02 P0 Austrian-Luxembourg administrative identity chain",
        "sources": pins,
        "austrianFirmenbuchProfile": a, "luxembourgOfficialHistoricalFiling": l, "gleifLevel1": g,
        "disposition": {
            "austrianExactProfiles": 1, "austrianRecordedCorporateShareholderRows": 1,
            "luxembourgExactLevel1Identities": 1, "crossCheckedSelectorsForSameLuxembourgIdentity": 3,
            "luxembourgFoundingSubscriberRows": 1, "reverseAustriaRelationshipInLuEvidence": "not shown; identity corroboration only",
            "separateFrenchLookup": {"url": FR_HELD_URL, "status": "timed out; not retried", "knownPriorLane": "c02-fr-legal-admin-denominator"},
            "runtimeAdmissions": 0,
        },
        "rights": {
            "gleif": "CC0 1.0; GLEIF LEI data terms",
            "evi": "freely accessible official selected register profile; linked publication terms are not a whole-page reuse grant; no client display approved",
            "gazette": "public historical filing; limited facts/locators only, no whole-file/third-party text reuse assumed",
        },
        "limitations": [
            "Austrian registry company entry, shareholder registry entry, Luxembourg deed, filing, issue and GLEIF copy dates are distinct.",
            "The Austrian role is only as filed; Luxembourg sources corroborate corporate identity, not a reverse statement or current ownership interval.",
            "The Austrian role row lacks a Luxembourg registry identifier; its bridge is unique exact corporate name after accent/case normalization and the independent Luxembourg RCS/LEI proofs.",
            "No acquisition closing date, equity percentage or ultimate/current Holding Groupe Diagnostic relationship established.",
            "No locations, persons, product, operating site, regulatory authorization, trade or partner facts are projected.",
        ],
    }


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("retained_originals", type=Path)
    print(json.dumps(replay(cli.parse_args().retained_originals), ensure_ascii=False, indent=2))
