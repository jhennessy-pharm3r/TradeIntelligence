"""Replay only 21 CFR § 807.39 from pinned local historical official-source copies."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import xml.etree.ElementTree as ET

GOV_BASE = "https://www.govinfo.gov/content/pkg/CFR-2025-title21-vol8/"
SUBJECT = "CFR-2025-title21-vol8-sec807-39"
POINT = "https://www.ecfr.gov/api/versioner/v1/full/"
XML_HASH = "e916e1eb5e277eaa39291d17897851d7bc85cf06e960fc66e599f060240583d9"
SOURCES = (
    ("govinfo-xhtml", "govinfo-807-39.html", GOV_BASE+"xhtml/"+SUBJECT+".html", 29232,
     "151d13075165ee98adb5f3606164a5d4e9c679f932b16d35b53b20fe3819775b", "2025-04-01"),
    ("govinfo-pdf", "govinfo-807-39.pdf", GOV_BASE+"pdf/"+SUBJECT+".pdf", 148248,
     "5b94df0bdee4609e579f35cdf7660e466bc5dc37a3515951905cd7ab456f1a00", "2025-04-01"),
    ("ecfr-date-point", "ecfr-2025-04-01-807-39.xml", POINT+"2025-04-01/title-21.xml?section=807.39",
     663, XML_HASH, "2025-04-01"),
    ("ecfr-date-point", "ecfr-2026-11-27-807-39.xml", POINT+"2026-11-27/title-21.xml?section=807.39",
     663, XML_HASH, "2026-11-27"),
)
HEAD_HASH = "6caf1fbdfd5fff324e1fb792ca33147327ffb4e4f1a549d81770b1a9110e3115"
PARA_HASH = "2f717e855a41746ad2439f1fc5e00d2cceeb1c4341a941fa4d2fa4a211598179"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(b):
    return hashlib.sha256(b).hexdigest()


def norm(s):
    return " ".join(s.split())


def txt(element):
    return norm("".join(element.itertext()))


def one(elements, message):
    result = list(elements)
    require(len(result) == 1, message)
    return result[0]


def verified(b, source):
    _, name, _, size, sha, _ = source
    require(len(b) == size and digest(b) == sha, f"{name}: original bytes mismatch")
    return b


def read_xhtml(b):
    root = ET.fromstring(b)

    def cls(element, name):
        return (e for e in element.iter() if name in e.attrib.get("class", "").split())

    def read(element, name):
        return txt(one(cls(element, name), f"GovInfo XHTML {name} not unique"))

    require(read(root, "FDSYSDATE") == "Date: 2025-04-01"
            and read(root, "FDSYSORIGDATE") == "Original Date: 2025-04-01"
            and read(root, "FDSYSVOLUME") == "Volume: 8"
            and read(root, "FDSYSNUMTITLE1").startswith("Title 21 - "), "GovInfo XHTML edition or title mismatch")
    sections = list(cls(root, "CFRGRANULE-SECTION"))
    section = one(sections, "GovInfo XHTML section not unique")
    require(read(section, "SECTION-SECTNO") == "§ 807.39", "GovInfo XHTML wrong section")
    return read(section, "SECTION-SECTNO")+" "+read(section, "SECTION-SUBJECT"), read(section, "P")


def read_ecfr(b):
    root = ET.fromstring(b)
    require(root.tag == "DIV8" and root.get("TYPE") == "SECTION" and root.get("N") == "807.39",
            "eCFR XML wrong section")
    metadata = json.loads(root.get("hierarchy_metadata", "{}"))
    require(metadata.get("citation") == "21 CFR 807.39"
            and metadata.get("path") == "/on/_SUBSTITUTE_DATE_/title-21/section-807.39", "eCFR XML citation mismatch")
    require([x.tag for x in root] == ["HEAD", "P"], "eCFR section fields mismatch")
    return txt(root[0]), txt(root[1])


def read_pdf(b):
    def pdf_text(args):
        return subprocess.run(
            ["pdftotext", "-f", "1", "-l", "1", "-enc", "UTF-8", "-layout", *args, "-", "-"],
            input=b, stdout=subprocess.PIPE, check=True, timeout=30,
        ).stdout.decode()
    full = pdf_text([])
    require("21 CFR Ch. I (4–1–25 Edition)" in full
            and re.search(r"(?m)^\s*94\s*$", full), "GovInfo PDF edition or printed-page mismatch")
    # Extract the reviewed right-column section block only, not adjacent provisions.
    block = pdf_text(["-x", "309", "-y", "175", "-W", "180", "-H", "117"])
    lines = [line.strip() for line in block.splitlines() if line.strip()]
    require(len(lines) == 12 and lines[0].startswith("§ 807.39 "), "GovInfo PDF section rectangle moved")
    para = re.sub(r"([a-z])-\n([a-z])", r"\1\2", "\n".join(lines[3:]))
    return norm(" ".join(lines[:3])), norm(para)


def check_agreement(sections):
    exact = tuple(sections)
    require(len(exact) == 4 and len(set(exact)) == 1, "source formats or sampled dates disagree")
    head, para = exact[0]
    require(digest(head.encode()) == HEAD_HASH and digest(para.encode()) == PARA_HASH,
            "exact reviewed heading or paragraph drift")


def hypothetical_context(representation):
    """Fixture screen only: stipulate exact input scope; do not decide any legal status."""
    if not isinstance(representation, str):
        return "unknown_representation"
    if representation == "stipulated_approval_impression_because_of_registration_or_number":
        return "matches_described_representation_type"
    if representation in {"stipulated_no_approval_representation", "stipulated_other_basis"}:
        return "not_a_match_on_stipulated_facts"
    return "unknown_representation"


def receipt(directory):
    parsers = (read_xhtml, read_pdf, read_ecfr, read_ecfr)
    rows = []
    sections = []
    for source, parser in zip(SOURCES, parsers, strict=True):
        kind, filename, url, size, sha, point = source
        sections.append(parser(verified((directory / filename).read_bytes(), source)))
        locator = ("§ 807.39, PDF page 1 (printed 94), right column" if kind == "govinfo-pdf"
                   else "§ 807.39, sole section")
        rows.append({"kind":kind, "filename":filename, "url":url, "bytes":size, "sha256":sha,
                     ("requestedAsOf" if kind == "ecfr-date-point" else "annualEditionAsOf"):point,
                     "locator":locator})
    check_agreement(sections)
    return {
        "schemaVersion":1, "verifiedOn":"2026-12-02", "citation":"21 CFR § 807.39",
        "scope":"U.S. device establishment registration or assignment or possession of a registration number",
        "sources":rows,
        "normalizedTextSha256":{"heading":HEAD_HASH,"paragraph":PARA_HASH},
        "observations":[
            "Registration of a device establishment or an assigned registration number does not itself indicate approval of the establishment or its products.",
            "The provision describes a representation creating an impression of official approval because of registration or possession of a registration number as misleading and constituting misbranding.",
        ],
        "coverage":{"provisionsAdmitted":1,"annualEditionFormats":2,"datePointChecks":2,"companyFindings":0},
        "limits":[
            "Annual edition revision date is not this provision's adoption or effective date.",
            "eCFR is an editorial compilation. Date-point provenance comes from the requested URLs, not an embedded date in the identical XML bodies.",
            "Agreement at the sampled dates does not establish an uninterrupted effective interval or current legal status.",
            "No applicant, filer, individual entity, product approval, marketing status, compliance outcome or shipment evaluated.",
        ],
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("originals", type=Path)
    ap.add_argument("--check", type=Path)
    args = ap.parse_args()
    out = json.dumps(receipt(args.originals), ensure_ascii=False, indent=2) + "\n"
    if args.check:
        require(args.check.read_bytes() == out.encode(), "committed receipt is not the exact replay")
    else:
        print(out, end="")


if __name__ == "__main__":
    main()
