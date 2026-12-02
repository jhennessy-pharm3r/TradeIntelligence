"""Replay two frozen Statistics Canada CIMT archives; project only verified aggregate value facts."""
import argparse
from collections import Counter, defaultdict
from hashlib import file_digest, sha256
import csv
import io
import json
from pathlib import Path
import re
import zipfile

CATALOGUE = "https://open.canada.ca/data/en/dataset/2909a648-5753-4924-878a-b069392d9cde"
GUIDE = "https://www150.statcan.gc.ca/n1/pub/13-605-x/2025001/article/00003-eng.htm"
LICENCE = "https://open.canada.ca/en/open-government-licence-canada/"
ZIP_URL = "https://www150.statcan.gc.ca/n1/pub/71-607-x/2021004/zip/CIMT-CICM_Imp_{}.zip"
PRODUCTS = ("901811", "901812")
ORIGINS = {"DE": ("155", "Germany"), "FR": ("154", "France")}
HS_LABELS = {
    "901811": "Instruments & appl, of electro-cardiographs,used in med/surg/dental/vet sciences",
    "901812": "Instruments & appl, of ultrasonic scanning, used in med/surg/dental/vet sciences",
}
HEADER = ("YearMonth/AnnéeMois", "HS{}", "Country/Pays", "Province", "State/État", "Value/Valeur",
          "Quantity/Quantité", "Unit of Measure/Unité de Mesure")
ARCHIVES = {
    2024: (81564708, "3f1dfb08f58cb20403bcfe9c876dfe60ca1a199741a8b5290d86ffd0ef36cbed",
           "2026-02-19T13:31:16Z", "202512"),
    2025: (86840318, "b4e36e0cfd5e8a3927cf76a7a16fc820dd599320757f134891c7494990f6f777",
           "2026-11-04T13:30:55Z", "202609"),
}
METADATA = {
    "catalogue.html": (CATALOGUE, 86695, "7a6552217c459cba4e9f196610b9b6339dcb5433b1a068dc46063c59b6111727"),
    "reference.html": (GUIDE, 101171, "376bb01379bac685279999049a2f7b4c3da475b7f633a34906911203224f974e"),
}
BOOKS = ("ODPF_3_HS6MDesc.TXT", "ODPF_6_CtyDesc.TXT", "ODPF_8_ProvDesc.TXT", "Note to User.docx")
EXPECTED_ROWS = {2024: {6: (4194801, 111), 10: (5925035, 134)}, 2025: {6: (4192509, 104), 10: (5928762, 122)}}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def member_receipt(archive, name):
    m = archive.getinfo(name)
    with archive.open(name) as f:
        digest = file_digest(f, "sha256").hexdigest()
    return {"path": name, "bytes": m.file_size, "sha256": digest, "crc32": f"{m.CRC:08x}",
            "zipMemberTimeWithoutTimezone": "%04d-%02d-%02dT%02d:%02d:%02d" % m.date_time}


def parse_records(rows, year, grain, provinces):
    months = {f"{year}{m:02d}" for m in range(1, 13)}
    header = tuple(field.format(grain) if i == 1 else field for i, field in enumerate(HEADER))
    require(tuple(next(rows)) == header, "Unexpected CIMT header")
    seen, found_months = set(), set()
    cells = defaultdict(int)
    total = zeros = negatives = 0
    for r in rows:
        total += 1
        require(len(r) == 8 and r[0] in months, "Unexpected CSV shape or year")
        found_months.add(r[0])
        prefix = r[1][:6]
        if prefix not in PRODUCTS or r[2] not in ORIGINS:
            continue
        month, code, origin, province, state, value, _, _ = r
        require(len(code) == grain and code.isascii() and code.isdecimal() and province in provinces and not state,
                "Unexpected target commodity or geography grain")
        key = (month, code, origin, province)
        require(key not in seen, "Duplicate selected archive row")
        require(re.fullmatch(r"-?(?:0|[1-9][0-9]*)", value) is not None, "Blank or malformed target value; never use zero")
        seen.add(key)
        n = int(value)
        cells[(month, prefix, origin, province)] += n
        zeros += n == 0
        negatives += n < 0
    require(found_months == months, "An archive reference month is missing")
    return dict(cells), {"allSourceRows": total, "selectedSourceRows": len(seen),
                         "reportedZeroRows": zeros, "reportedNegativeRows": negatives}


def read_metadata(archive, prefix, year, revision):
    months = (f"{year}01", f"{year}12")
    entries = [archive.read(prefix + file).decode("latin1").splitlines() for file in BOOKS[:3]]
    products, countries, provinces = {}, {}, set()
    for row in entries[0]:
        fields = row.split()
        if not fields or fields[0] not in PRODUCTS or not fields[1] <= months[0] <= months[1] <= fields[2]:
            continue
        code = fields[0]
        require(code not in products and fields[-2:] == ["ODPFN023_3", revision], "Duplicate/mismatched product dictionary")
        description = row[29:109].strip()
        require(description == HS_LABELS[code], "Publisher product label mismatch")
        products[code] = {"labelAsPrinted": description, "labelFromMonth": fields[1], "labelThroughMonth": fields[2]}
    for row in entries[1]:
        f = row.split()
        if not f or f[0] not in ORIGINS or not f[2] <= months[0] <= months[1] <= f[3]:
            continue
        require(f[0] not in countries and (f[1], row[25:105].strip()) == ORIGINS[f[0]]
                and f[-2:] == ["ODPFN023_6", revision], "Origin dictionary mismatch")
        countries[f[0]] = f[1]
    for row in entries[2]:
        f = row.split()
        if f and f[2] <= months[0] <= months[1] <= f[3]:
            require(f[-2:] == ["ODPFN023_8", revision], "Province dictionary mismatch")
            require(f[1] not in provinces, "Ambiguous province dictionary")
            provinces.add(f[1])
    require(set(products) == set(PRODUCTS) and set(countries) == set(ORIGINS) and provinces,
            "Incomplete scope dictionaries")
    with zipfile.ZipFile(io.BytesIO(archive.read(prefix + BOOKS[3]))) as doc:
        require(b"Harmonized" in doc.read("word/document.xml"), "Missing technical metadata note")
    return products, provinces


def national(year, source):
    cat, contribution = defaultdict(int), Counter()
    for (month, code, origin, _province), value in source.items():
        cat[(month, code, origin)] += value
        contribution[(month, code, origin)] += 1
    rows = []
    for m in range(1, 13):
        for origin in ORIGINS:
            for p in PRODUCTS:
                key = f"{year}{m:02d}", p, origin
                v = cat.get(key)
                rows.append({"month": f"{year}-{m:02d}", "reportedOrigin": origin, "productCode": p,
                             "valueCad": v, "reportedClearanceRows": contribution[key] if v is not None else None,
                             "status": "observedSum" if v is not None else "noSelectedSourceRow"})
    return rows


def annual(rows):
    totals = []
    for year in ARCHIVES:
        for origin in ORIGINS:
            for p in PRODUCTS:
                series = [r["valueCad"] for r in rows if r["month"].startswith(str(year))
                          and r["reportedOrigin"] == origin and r["productCode"] == p]
                require(len(series) == 12, "Annual candidate lacks its complete month grid")
                n = sum(v is not None for v in series)
                totals.append({"year": year, "reportedOrigin": origin, "productCode": p,
                               "monthsObserved": n, "valueCad": sum(series) if n == 12 else None})
    return totals


def replay(directory):
    meta, provenance, monthly = [], [], []
    for f, (url, size, h) in METADATA.items():
        b = (directory / f).read_bytes()
        require(len(b) == size and sha256(b).hexdigest() == h, "Unreviewed public metadata bytes")
        if f == "catalogue.html":
            require(b"Open Government Licence - Canada" in b and b"CIMT-CICM_Imp_2025.zip" in b, "Licence or catalogue mismatch")
        else:
            require(b"province or territory of clearance" in b and b"Free on  Board (FOB)" in b and
                    b"collected in  Canadian dollars" in b, "Valuation or currency documentation mismatch")
        meta.append({"url": url, "file": f, "bytes": size, "sha256": h})
    for year, (size, digest, modified, revision) in ARCHIVES.items():
        path = directory / f"imports{year}.zip"
        with path.open("rb") as f:
            require(path.stat().st_size == size and file_digest(f, "sha256").hexdigest() == digest,
                    "Unreviewed or incomplete ZIP original")
        with zipfile.ZipFile(path) as z:
            require(len(z.namelist()) == len(set(z.namelist())) == 13, "Archive member inventory differs")
            prefix = f"CIMT-CICM_Imp_{year}/"
            lookup, provinces = read_metadata(z, prefix, year, revision)
            if year == 2024:
                known = lookup
            else:
                require(known == lookup, "Classification descriptions diverge by vintage")
            files, levels, counts = [], {}, {}
            for g, n in [(6, "015"), (10, "014")]:
                member = prefix + f"ODPFN{n}_{year}12N.csv"
                files.append(member_receipt(z, member))
                with z.open(member) as f:
                    cells, count = parse_records(csv.reader(io.TextIOWrapper(f, encoding="utf-8", newline=""), strict=True),
                                                 year, g, provinces)
                require((count["allSourceRows"], count["selectedSourceRows"]) == EXPECTED_ROWS[year][g],
                        "Unexpected inventory count")
                levels[g], counts[f"hs{g}"] = cells, count
            require(levels[6] == levels[10], "HS6 and re-aggregated HS10 disagree at exact clearance grain")
            files.extend(member_receipt(z, prefix + book) for book in BOOKS)
            monthly.extend(national(year, levels[6]))
            provenance.append({"referenceYear": year, "originalUrl": ZIP_URL.format(year), "file": path.name,
                               "bytes": size, "sha256": digest, "httpLastModifiedUtcAtCapture": modified,
                               "dictionaryCodeDateAsPrinted": revision, "members": files,
                               "checkedRows": counts, "matchingClearanceCells": len(levels[6])})
    aggregates = annual(monthly)
    return {"schema": "tradeintelligence.statcan-cimt-bilateral-equipment.v1", "capturedOnUtc": "2026-12-02",
            "publisher": "Statistics Canada", "licence": {"name": "Open Government Licence – Canada", "url": LICENCE},
            "metadataOriginals": meta, "sourceArchives": provenance,
            "scope": {"reportingArea":"Canada", "flow":"imports", "originRole":"reported country of origin, not country of export/shipping",
                      "origins": {k:v[1] for k,v in ORIGINS.items()}, "publishedHs6Descriptions": known,
                      "valueUnit":"CAD, unscaled nominal dollars", "valuation":"customs basis; FOB at place of direct shipment",
                      "derivation":"sum of exact published province/territory of clearance value rows; not publisher-printed national totals",
                      "annualRule":"annual value only when all twelve selected month cells are observed"},
            "counts": {"monthlyExpected": len(monthly), "monthlyObserved": sum(m["valueCad"] is not None for m in monthly),
                       "monthlyUnknown": sum(m["valueCad"] is None for m in monthly),
                       "annualObserved": sum(a["valueCad"] is not None for a in aggregates),
                       "annualUnknown": sum(a["valueCad"] is None for a in aggregates)},
            "months": monthly, "years": aggregates,
            "limits": ["Not company trade, shipping country, route, shipment count, product mapping or tariff evidence.",
                       "An absent selected key is unknown, not zero. Other equipment, countries and years were not assessed.",
                       "Distinct archival dataset snapshots, not as-issued monthly observations or a shared series with U.S. FT900 or Eurostat."]}


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("originals", type=Path)
    cli.add_argument("--check", type=Path)
    args = cli.parse_args()
    encoded = json.dumps(replay(args.originals), ensure_ascii=False, indent=2) + "\n"
    if args.check:
        require(args.check.read_bytes() == encoded.encode(), "Checked projection differs")
        print("CIMT exact bilingual country/commodity reconciled: 95 observed monthly cells; one unknown")
    else:
        print(encoded, end="")
