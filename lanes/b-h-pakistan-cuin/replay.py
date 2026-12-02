"""Verify two CUIN observations, their bounded formatting, and unjoined history."""
import argparse
from datetime import date, datetime
from hashlib import sha256
from html import unescape
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from xml.etree import ElementTree

HERE = Path(__file__).resolve().parent
RECEIPT = json.loads((HERE / "receipt.json").read_bytes())
ARCHIVE_NAME = "MARTIN DOW MARKER SPECIALITIES (PRIVATE) LIMITED"
COMPANY_NAME = "Martin Dow Specialities (Private) Limited"
EXCLUSIONS = {"437": "MARTIN DOW MARKER LIMITED", "3558": "MARTIN DOW MARKERS LIMITED"}
XID = re.compile(rb'(<input type="hidden" class="XID" id="XID" value=")[a-f0-9]{40}(" />)')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def pin(data):
    return dict(bytes=len(data), sha256=sha256(data).hexdigest())


def redact_one_request_token(raw):
    cleaned, count = XID.subn(lambda hit: hit[1] + b"0" * 40 + hit[2], raw)
    require(count == 1, "Expected exactly one documented volatile hidden request token")
    return cleaned


def verify(raw, source, name, content_equivalence=False):
    require(raw.startswith(b"%PDF-") if name.endswith(".pdf") else b"<html" in raw.lower()[:1024],
            f"Wrong original media type: {name}")
    if pin(raw) in source["original_captures"]:
        return True
    require(content_equivalence and name.endswith(".html") and "content_pin_excluding_single_xid" in source,
            f"Changed or unknown exact original: {name}")
    require(pin(redact_one_request_token(raw)) == source["content_pin_excluding_single_xid"],
            f"Changed content beyond the one documented volatile request token: {name}")
    return False


def pdf_text(root, filename, page, option="-layout"):
    cmd = ["pdftotext", "-f", str(page), "-l", str(page), option, str(root/filename), "-"]
    return subprocess.check_output(cmd)


def names_from_registry_page(xml):
    pages = ElementTree.fromstring(xml).findall(".//{*}page")
    require(len(pages) == 1, "Expected one official archive page")
    words = [(float(n.get("xMin")), float(n.get("yMin")), n.text or "")
             for n in pages[0].findall(".//{*}word")]
    # A wrapped company name occupies the fixed column midpoints for its own
    # first-column CUIN, not the adjacent numbered entries.
    rows = sorted((y, token) for x, y, token in words if 54 <= x <= 58 and re.fullmatch(r"[0-9]{1,7}", token))
    start = [i for i, (_, cuin) in enumerate(rows) if cuin == "63262"]
    require(len(start) == 1 and 0 < start[0] < len(rows)-1, "CUIN row missing or ambiguous")
    i = start[0]
    require([cuin for _, cuin in rows[i-1:i+2]] == ["437", "63262", "3558"],
            "Unexpected neighbouring CUINs; no name fallback")
    result = {}
    for j in (i-1, i, i+1):
        y, cuin = rows[j]
        lo = (y + rows[j-1][0])/2 if j > 0 else y-6
        hi = (y + rows[j+1][0])/2 if j+1 < len(rows) else y+6
        text = " ".join(token for x, yy, token in sorted(words, key=lambda a:(a[1],a[0]))
                        if 79 <= x < 194 and lo <= yy < hi)
        when = [token for x, yy, token in words if 490 <= x < 545 and abs(yy-y) < .2]
        require(len(when) == 1 and re.fullmatch(r"[0-9]{2}-[A-Za-z]{3}-[0-9]{2}", when[0]),
                "Missing or ambiguous auditor date")
        result[cuin] = (text, datetime.strptime(when[0], "%d-%b-%y").date().isoformat())
    require(result["63262"][0] == ARCHIVE_NAME and all(result[key][0] == name for key,name in EXCLUSIONS.items()),
            "Wrong legal label or neighbouring entity")
    return result


def words_only(html):
    return " ".join(unescape(re.sub(r"<[^>]*>", " ", html)).split())


def company_identity(html):
    blocks = re.findall(r'<section class="legal-info-sec">(.+?)</section>', html, re.S)
    require(len(blocks) == 1, "Expected one company legal information block")
    name = re.findall(r"<h3\b[^>]*>(.+?)</h3>", blocks[0], re.S)
    row = [words_only(p) for p in re.findall(r"<p\b[^>]*>(.+?)</p>", blocks[0], re.S)]
    values = [p for p in row if p.startswith("CUIN:")]
    require(len(name) == len(values) == 1 and words_only(name[0]) == COMPANY_NAME,
            "Company legal name or CUIN label missing/ambiguous")
    match = re.fullmatch(r"CUIN: ([0-9]{7}) / DOI ([0-9]{2}/[0-9]{2}/[0-9]{4})", values[0])
    require(match is not None, "Invalid company CUIN/DOI field")
    return match[1], datetime.strptime(match[2], "%d/%m/%Y").date().isoformat()


def count_form_cells(pgm):
    magic, size, maximum, pixels = pgm.split(b"\n", 3)
    require(magic == b"P5" and size == b"195 18" and maximum == b"255" and len(pixels) == 3510,
            "Unexpected official Form 4 crop format")
    columns = [i for i in range(195) if sum(pixels[195*y+i] < 110 for y in range(18)) >= 16]
    groups = [i for j,i in enumerate(columns) if j == 0 or i != columns[j-1]+1]
    require(len(groups) == 8 and all(24 <= b-a <= 27 for a,b in zip(groups,groups[1:])),
            "The exact first field does not have seven boxes")
    return len(groups)-1


def close_cuin_pair(archive_id, company_id, width):
    require(width == 7 and re.fullmatch(r"[1-9][0-9]{0,6}", archive_id) and
            re.fullmatch(r"[0-9]{7}", company_id), "Invalid CUIN format")
    require(archive_id == "63262" and company_id == "0063262" and archive_id.zfill(width) == company_id,
            "Not the exact reviewed same-identifier pair")
    return company_id


def competition_context(text):
    targets = [(24, "Merck Specialities (Private) Limited"), (25, "Merck (Private) Limited")]
    require("Annual Report 2017" in " ".join(text.split()), "Unexpected report vintage")
    rows = []
    for number,name in targets:
        hits = re.findall(rf"(?m)^\s*{number}[.]\s+(.+?)(?=^\s*{number+1}[.])", text, re.S)
        require(len(hits) == 1 and " ".join(hits[0].split()) == f"Acquisition of shares of {name} by Martin Dow Limited.",
                "Competition annual report distinct scoped entries not located")
        rows.append(dict(number=number, named_target=name, named_acquirer="Martin Dow Limited"))
    return rows


def timeline_year(html):
    slides = re.split(r'<div class="swiper-slide">', html)
    target = "Launch of a new identity for Martin Dow Specialities Ltd."
    matches = [item for item in slides[1:] if target in item]
    require(len(matches) == 1 and matches[0].count(target) == 1, "Ambiguous identity-launch context")
    year = re.findall(r'<li class="active-li">\s*<h5>\s*([0-9]{4})\s*</h5>', matches[0])
    require(year == ["2021"], "Unexpected company-reported timeline year")
    return 2021


def replay(root):
    archive = pdf_text(root, "auditors.pdf", 1).decode()
    require(all(re.search(r"\b"+re.escape(x)+r"\b", archive[:500]) for x in
                ("CUIN","Company Name","Auditor Appointment")) and re.search(r"Auditor Appointment\s+.*\bDate\b", archive[:500], re.S),
            "Unexpected SECP header/date field")
    records = names_from_registry_page(pdf_text(root, "auditors.pdf", 38, "-bbox-layout"))
    number, doi = company_identity((root/"company-about.html").read_text())
    title = " ".join(pdf_text(root, "secp-form.pdf",129).decode().split())
    require(title.startswith("FORM-4") and "1.1 CUIN (Corporate Unique Identification Number)" in title,
            "Changed form identity")
    crop = subprocess.check_output(["pdftoppm","-f","129","-l","129","-r","72","-x","245","-y","248",
                                    "-W","195","-H","18","-gray","-singlefile",str(root/"secp-form.pdf")],
                                   stderr=subprocess.DEVNULL)
    width = count_form_cells(crop)
    key = close_cuin_pair("63262",number,width)
    require("CHAPTER 6: MERGERS & EXEMPTIONS" in " ".join(pdf_text(root,"ccp-report.pdf",46).decode().split()),
            "Changed prior Competition Commission chapter header")
    context = competition_context(pdf_text(root,"ccp-report.pdf",47).decode())
    return dict(registry_archive=dict(file="auditors.pdf",page=38,column_header_page=1,cuin_as_shown="63262",
                    name_as_shown=records["63262"][0],auditor_appointment_date_as_shown=records["63262"][1]),
                company_self_report=dict(file="company-about.html",section="Legal information",cuin_as_shown=number,
                    name_as_shown=COMPANY_NAME,incorporation_date_as_self_reported=doi),
                format_reference=dict(file="secp-form.pdf",page=129,form="Form 4, section 1.1",cuin_boxes=width),
                bounded_link=dict(kind="same identifier after reviewed left padding for this pair",comparison_key=key,
                    entity_link_to_drap_role_resolved=False,legal_rename_effective_date=None,dated_ownership_resolved=False,
                    present_status_resolved=False,verified_external_partners_added=0),
                registry_nonmatches=[dict(cuin_as_shown=k,name_as_shown=records[k][0]) for k in EXCLUSIONS],
                historical_context=dict(competition_report=dict(file="ccp-report.pdf",page=47,report_year=2017,chapter_header_page=46,
                    entries=context,transaction_date_established=False,cuin_link_established=False),
                    group_timeline=dict(file="group-about.html",section="Our Journey",
                    year_as_reported=timeline_year((root/"group-about.html").read_text()),
                    description="Group reports an identity launch for Martin Dow Specialities Ltd.",legal_rename_documented=False)))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    mode = p.add_mutually_exclusive_group(required=True)
    mode.add_argument("--originals", type=Path, help="Offline exact captured bytes only")
    mode.add_argument("--fetch", action="store_true", help="Official originals; allow only specifically pinned HTML content equivalence")
    args = p.parse_args()
    with TemporaryDirectory() as temp:
        root = args.originals or Path(temp)
        variants = 0
        for name, source in RECEIPT["sources"].items():
            path=root/name
            if args.fetch:
                subprocess.run(["curl","-fsSL","--proto","=https","--proto-redir","=https","--max-time","60",
                                "--max-filesize",str(source["original_captures"][0]["bytes"]),"-o",str(path),source["url"]],
                               check=True)
            variants += not verify(path.read_bytes(),source,name,args.fetch)
        require(replay(root) == RECEIPT["projection"], "Bounded source projection changed")
    print(f"Verified five source artifacts; {5-variants} exact byte matches, {variants} HTML content-equivalent variant(s).")
    print("One bounded CUIN-format match; no external partner or resolved name/ownership dates.")


if __name__ == "__main__":
    main()
