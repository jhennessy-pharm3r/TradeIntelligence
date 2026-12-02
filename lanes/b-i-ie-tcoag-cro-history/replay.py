"""Replay one Ireland CRO Gazette name-change row and its exact register record."""
import argparse
import csv
from datetime import date, datetime
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from xml.etree import ElementTree
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
RECEIPT = json.loads((HERE / "receipt.json").read_bytes())
REGISTER = "companies.csv.zip"
DATASET_ID = "bf6f837d-0946-4c14-9a99-82cd6980c121"
RESOURCE_ID = "3fef41bc-b8f4-4b10-8434-ce51c29b1bba"
URLS = {
    "gazette.pdf": "https://cro.ie/wp-content/uploads/2024/04/CN_30APR10_E.pdf.pdf",
    REGISTER: f"https://opendata.cro.ie/dataset/{DATASET_ID}/resource/{RESOURCE_ID}/download/companies.csv.zip",
    "dataset.json": "https://opendata.cro.ie/api/3/action/package_show?id=companies",
}
COMPANY = "482053"
PREVIOUS = "DSB HEMOSTASIS LIMITED"
NEW = "TCOAG IRELAND LIMITED"
FIELDS = ("company_num", "company_name", "company_reg_date", "company_name_eff_date")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def verify(path, pin):
    with path.open("rb") as file:
        digest = hashlib.file_digest(file, "sha256").hexdigest()
    require(path.stat().st_size == pin["bytes"] and digest == pin["sha256"], f"Changed original bytes: {path.name}")


def gazette(xhtml):
    pages = ElementTree.fromstring(xhtml).findall(".//{*}page")
    require(len(pages) == 1 and float(pages[0].get("width")) == 612 and float(pages[0].get("height")) == 792,
            "Expected only the reviewed Gazette physical page")
    lines = [(float(line.get("xMin")), float(line.get("yMin")),
              " ".join(w.text or "" for w in line.findall("{*}word")))
             for line in pages[0].findall(".//{*}line")]
    top = [text for _, y, text in lines if y < 70]
    issues = [m for text in top if (m := re.fullmatch(r"CRO GAZETTE, FRIDAY, (\d{1,2})th ([A-Za-z]+ \d{4})", text))]
    headings = [m for text in top if (m := re.fullmatch(r"REGISTRATION OF CHANGE OF NAME BETWEEN (.+) AND (.+)", text))]
    require(len(issues) == len(headings) == 1 and top.count("3") == 1, "Wrong Gazette issue or name-change section")
    issue = datetime.strptime(f"{issues[0][1]} {issues[0][2]}", "%d %B %Y").date()
    first, last = (datetime.strptime(v, "%d-%b-%Y").date() for v in headings[0].groups())

    def column(a, b, ymin, ymax):
        return [(y, value) for x, y, value in lines if a <= x < b and ymin <= y < ymax]

    company_col, name_col, date_col = (295, 333), (333, 510), (510, 555)
    for bounds, labels in ((company_col, ["Company", "Number"]), (name_col, ["Company", "Name"]),
                           (date_col, ["Date Of", "Registration"])):
        require([t for _, t in sorted(column(*bounds, 70, 97))] == labels, "Wrong Gazette right-column headers")
    ids = [(x, y) for x, y, t in lines if t == COMPANY]
    require(len(ids) == 1 and company_col[0] <= ids[0][0] < company_col[1], "Wrong or duplicate Gazette company number")
    anchor = ids[0][1]
    require(97 <= anchor < 105, "Review anchor left the first right-column entry")
    names = sorted(column(*name_col, anchor-0.2, anchor+12))
    require(len(names) == 2 and names[0][0] == anchor and names[1][0] > anchor, "Expected exactly one wrapped name cell")
    split = " ".join(t for _, t in names).split(" Changed To ")
    require(split == [PREVIOUS, NEW], "Wrong former/new name distinction")
    dates = sorted(column(*date_col, anchor-0.2, anchor+0.2))
    require(len(dates) == 1 and dates[0][0] == anchor, "Gazette date is not bound to same row")
    as_shown = dates[0][1]
    registered = datetime.strptime(as_shown, "%d/%m/%Y").date()
    require(registered.strftime("%d/%m/%Y") == as_shown and first <= registered <= last <= issue,
            "Name-registration date outside issue window")
    return {
        "companyNumberAsShown": COMPANY, "previousNameAsShown": split[0], "newNameAsShown": split[1],
        "nameChangeRegisteredOn": registered.isoformat(), "nameChangeDateAsShown": as_shown,
        "gazetteIssueDate": issue.isoformat(), "reportWindowStart": first.isoformat(), "reportWindowEnd": last.isoformat(),
        "physicalPage": 3, "printedPage": 3, "table": "registration of change of name", "tableSide": "right", "rowOnSide": 1,
    }


def register_csv(text):
    data = csv.DictReader(text, strict=True)
    require(data.fieldnames and len(data.fieldnames) == len(set(data.fieldnames)) and set(FIELDS) <= set(data.fieldnames),
            "Changed CRO company CSV field contract")
    sightings, controls = [], {PREVIOUS: 0, NEW: 0}
    rows = 0
    for logical, row in enumerate(data, start=2):
        require(None not in row and all(row.get(k) is not None for k in FIELDS), "Malformed CRO company file row")
        rows += 1
        no, name = row["company_num"], row["company_name"]
        if name in controls and no != COMPANY:
            controls[name] += 1
        if no == COMPANY:
            sightings.append((logical, {key: row[key] for key in FIELDS}))
    require(len(sightings) == 1, "Exact CRO company number missing or duplicated")
    logical, company = sightings[0]
    require(company["company_name"] == NEW, "CRO register name differs for exact company number")
    start = date.fromisoformat(company["company_reg_date"])
    naming = date.fromisoformat(company["company_name_eff_date"])
    require(start.isoformat() == company["company_reg_date"] and naming.isoformat() == company["company_name_eff_date"]
            and start < naming, "Invalid distinct company-registration and name-effective fields")
    return {
        "companyNumberAsShown": company["company_num"], "companyNameAsShown": company["company_name"],
        "companyRegistrationDateField": start.isoformat(), "nameEffectiveDateField": naming.isoformat(),
        "logicalRecordIncludingHeader": logical, "recordsScanned": rows, "exactNumberRows": len(sightings),
        "otherNumberNameOnlyControls": [{"literal": k, "rows": n} for k, n in controls.items()],
    }


def verify_dataset(path):
    raw = json.loads(path.read_bytes())
    require(raw.get("success") is True, "CRO dataset metadata is not a successful response")
    result = raw["result"]
    require(result["id"] == DATASET_ID and result["title"] == "Company Records" and
            result["license_id"] == "CC-BY-4.0" and result["license_url"] == RECEIPT["rights"]["openDataLicenceUrl"],
            "Unexpected CRO dataset or reuse terms")
    candidate = [r for r in result["resources"] if r["id"] == RESOURCE_ID]
    require(len(candidate) == 1 and candidate[0]["url"] == URLS[REGISTER] and candidate[0]["format"] == "CSV",
            "The reviewed archive is not bound to this public resource")
    return {
        "datasetId": DATASET_ID, "resourceId": RESOURCE_ID, "licenceIdAsShown": result["license_id"],
        "licenceUrl": result["license_url"], "resourceLastModifiedAsShown": candidate[0]["last_modified"],
        "resourceLastModifiedTimeZone": None,
    }


def read_member(path):
    target = RECEIPT["companiesMember"]
    with ZipFile(path) as archive:
        members = archive.infolist()
        require(len(members) == 1 and members[0].filename == target["filename"], "Unexpected ZIP member scope")
        member = members[0]
        require(member.file_size == target["bytes"] and f"{member.CRC:08x}" == target["crc32"] and
                datetime(*member.date_time).isoformat() == target["zipMemberLocalTimestamp"], "Changed ZIP member metadata")
        with archive.open(member) as file:
            require(hashlib.file_digest(file, "sha256").hexdigest() == target["sha256"], "Changed CRO company member bytes")
        with archive.open(member) as file:
            with io.TextIOWrapper(file, encoding="utf-8-sig", newline="") as text:
                return register_csv(text)


def confirm(event, company):
    require(event["companyNumberAsShown"] == company["companyNumberAsShown"] and
            event["newNameAsShown"] == company["companyNameAsShown"] and
            event["nameChangeRegisteredOn"] == company["nameEffectiveDateField"],
            "Gazette and company-row identifiers, name or date disagree")


def replay(inputs):
    require({name: pin["url"] for name, pin in RECEIPT["sources"].items()} == URLS, "Unexpected official source scope")
    for name, pin in RECEIPT["sources"].items():
        verify(inputs/name, pin)
    event = gazette(subprocess.check_output(
        ["pdftotext", "-f", "3", "-l", "3", "-bbox-layout", str(inputs/"gazette.pdf"), "-"],
    ))
    resource = verify_dataset(inputs/"dataset.json")
    company = read_member(inputs/REGISTER)
    confirm(event, company)
    return {"gazetteNameRegistration": event, "openCompanyRecord": company, "companyDatasetResource": resource}


def fetch(path):
    for name, url in URLS.items():
        subprocess.run(["curl", "-fsSL", "--proto", "=https", "--proto-redir", "=https", "--retry", "1",
                        "--max-time", "150", "--max-filesize", str(RECEIPT["sources"][name]["bytes"]),
                        "-o", str(path/name), url], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--originals", type=Path, help="Check exact saved official captures offline")
    args = parser.parse_args()
    with TemporaryDirectory() as temp:
        path = args.originals or Path(temp)
        if not args.originals:
            fetch(path)
        output = replay(path)
    require(output == RECEIPT["projection"], "Changed CRO source facts")
    print("Verified 3 exact CRO originals, one Gazette name registration, one exact company-number row.")


if __name__ == "__main__":
    main()
