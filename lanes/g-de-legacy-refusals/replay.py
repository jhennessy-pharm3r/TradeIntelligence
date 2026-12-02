"""Bounded official FDA legacy refusal report screen; no bulk or shipment substitution."""
import argparse
import csv
from datetime import datetime
from hashlib import sha256
from html.parser import HTMLParser
from io import BytesIO, TextIOWrapper
import json
from pathlib import Path
import re
from time import sleep
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zipfile import ZipFile


BASE = "https://www.accessdata.fda.gov/scripts/ImportRefusals/"
REPORT = BASE + "index.cfm"
INTRO = REPORT + "?action=facades.intro"
PUBLIC_SCRIPT = BASE + "JS/pageJS/intro.js"
MISSING = BASE + "downloads/Import_Refusal_2019-2023.zip"
CONTROL_URL = BASE + "downloads/Import_Refusal_2024-present.zip"
CONTROL_MEMBER = "REFUSAL_ENTRY_2024-Oct2026.csv"
CONTROL_SHA = "3600b9473c27352272a1abb58593331681cda5f3bf6260fdd5438212e33b164a"
CONTROL_MONTH = "2024-01"
COUNTRY, LABEL = "DE", "Germany"
FEI, NAME = "3003943960", "TCOAG DEUTSCHLAND GMBH"
FEI_SOURCE = (
    "https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/"
    "f702696c3c78da8ef6968d24f8a354e3103adb49/"
    "lanes/c-fda-identity/registration-identity-receipt.json"
)
MONTHS = tuple(f"{year}-{month:02d}" for year in range(2019, 2024) for month in range(1, 13))
CAP = 12_000_000


def hash_bytes(raw):
    return sha256(raw).hexdigest()


def canonical_json(value):
    return (json.dumps(value, indent=2, ensure_ascii=True, sort_keys=True) + "\n").encode()


def request(url, params=None):
    # Both POSTs are public, read-only actions in the publisher's visible legacy UI script.
    payload = None if params is None else urlencode(params).encode("ascii")
    method = "GET" if payload is None else "POST"
    sleep(0.45)
    try:
        try:
            response = urlopen(Request(url, data=payload, method=method), timeout=22)
        except HTTPError as error:
            response = error
        with response:
            body = response.read(CAP + 1)
            meta = {
                "http_status": response.code,
                "method": method,
                "content_type": response.headers.get_content_type(),
            }
            if response.geturl() != url or len(body) > CAP:
                return {**meta, "read_state": "unexpected_destination_or_size"}, None
            return {**meta, "bytes": len(body), "sha256": hash_bytes(body)}, body
    except (OSError, URLError):
        return {"http_status": None, "method": method, "read_state": "transport_error"}, None


def german_count(raw):
    data = json.loads(raw)
    arrays = [data["DATA"][k] for k in ("ISO_CNTRY_CODE", "NAME", "REF_COUNT")]
    total = data["ROWCOUNT"]
    if type(total) is not int or total <= 0 or any(type(col) is not list or len(col) != total for col in arrays):
        raise ValueError("unrecognized summary shape")
    if any(type(count) is not int or count < 0 for count in arrays[2]):
        raise ValueError("invalid summary count")
    scoped = [(label, count) for code, label, count in zip(*arrays) if code == COUNTRY]
    if len(scoped) > 1 or (scoped and scoped[0][0] != LABEL):
        raise ValueError("wrong or ambiguous country in summary")
    return scoped[0][1] if scoped else 0


class ReportSelection(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.groups = 0
        self.depth = 0
        self.current = None
        self.rows = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "div":
            if attrs.get("id") == "lgRefusalOptions":
                self.groups += 1
                if self.depth:
                    raise ValueError("nested report sets")
                self.depth = 1
            elif self.depth:
                self.depth += 1
        if self.depth and tag == "loption":
            if self.current is not None:
                raise ValueError("nested refusal rows")
            self.current = [attrs.get("value", ""), []]

    def handle_data(self, data):
        if self.current is not None:
            self.current[1].append(data)

    def handle_endtag(self, tag):
        if tag == "loption" and self.current is not None:
            self.rows.append((self.current[0], "".join(self.current[1])))
            self.current = None
        if tag == "div" and self.depth:
            self.depth -= 1


def parse_rows(raw, period, expected):
    text = raw.decode("utf-8", errors="strict")
    if not re.search(r"Refusal Actions by FDA as Recorded in OASIS for\s+Germany\s*</p>", text, re.I):
        raise ValueError("wrong report heading")
    p = ReportSelection()
    p.feed(text)
    p.close()
    if p.groups != 1 or p.depth or p.current is not None or len(p.rows) != expected:
        raise ValueError("report rows did not reconcile")
    out = {}
    for field, contents in p.rows:
        key = tuple(part.strip() for part in field.split("|"))
        chunks = contents.split("||")
        if len(key) != 4 or not all(key[:3]) or len(chunks) != 5:
            raise ValueError("unrecognized refusal line grain")
        fei, name, _, date, _ = (s.strip() for s in chunks)
        day = datetime.strptime(date, "%d-%b-%Y").date().isoformat()
        if day[:7] != period or (*key, day) in out:
            raise ValueError("wrong month or duplicate refusal line")
        # Raw keys and non-scope names stay in memory; no row dumps.
        out[(*key, day)] = (fei, name)
    return out


def month_report(period, fetch=request):
    year, month = period.split("-")
    meta, raw = fetch(REPORT, {
        "action": "facades.getCountryProductList", "DYear": year, "DMonth": int(month), "LType": "C",
    })
    result = {
        "period": period, "summary": meta, "state": "unknown",
        "rows_checked": None, "exact_matches": None, "same_fei_different_name": None,
    }
    if meta["http_status"] != 200 or raw is None:
        result["reason"] = "summary_unavailable"
        return result, None
    try:
        count = german_count(raw)
    except (ValueError, TypeError, KeyError):
        result["reason"] = "unreconciled_summary"
        return result, None
    result["summary_germany_rows"] = count
    if not count:
        result.update(state="no_germany_rows_in_report", rows_checked=0, exact_matches=[], same_fei_different_name=0)
        return result, {}
    meta, raw = fetch(REPORT, {
        "action": "facades.selection", "DYear": year, "DMonth": int(month),
        "theType": "C", "theCode": COUNTRY, "screenSize": 1280,
    })
    result["selection"] = meta
    if meta["http_status"] != 200 or raw is None:
        result["reason"] = "selection_unavailable"
        return result, None
    try:
        rows = parse_rows(raw, period, count)
    except (ValueError, TypeError, KeyError):
        result["reason"] = "unreconciled_selection"
        return result, None
    hits = []
    aliases = 0
    for key, (fei, name) in rows.items():
        if fei != FEI:
            continue
        if name.casefold() != NAME.casefold():
            aliases += 1
        else:
            hits.append({"refusal_date": key[-1], "source_line_key_sha256": hash_bytes("|".join(key).encode())})
    result.update(state="reconciled_report_rows", rows_checked=len(rows),
                  exact_matches=sorted(hits, key=lambda item: (item["refusal_date"], item["source_line_key_sha256"])),
                  same_fei_different_name=aliases)
    return result, rows


def official_control_rows(raw):
    if hash_bytes(raw) != CONTROL_SHA:
        raise ValueError("control ZIP changed; use the exact previously reviewed official bytes")
    out = {}
    with ZipFile(BytesIO(raw)) as archive, archive.open(CONTROL_MEMBER) as member:
        crc = archive.getinfo(CONTROL_MEMBER).CRC
        for row in csv.DictReader(TextIOWrapper(member, encoding="utf-8-sig", newline="")):
            if row["ISO_CNTRY_CODE"] != COUNTRY:
                continue
            date = datetime.strptime(row["REFUSAL_DATE"].strip(), "%d-%b-%y").date().isoformat()
            if date[:7] != CONTROL_MONTH:
                continue
            key = tuple(row[k].strip() for k in ("ENTRY_NUM", "RFRNC_DOC_ID", "LINE_NUM", "LINE_SFX_ID")) + (date,)
            if key in out:
                raise ValueError("nonunique ZIP control")
            out[key] = (row["MFG_FIRM_FEI_NUM"].strip(), row["LGL_NAME"].strip())
    return out, f"{crc:08x}"


def compare_control(report, original):
    if not report or not original:
        raise ValueError("control must have real positive source lines")
    common = report.keys() & original.keys()
    matches = sum(report[key] == original[key] for key in common)
    return {
        "legacy_rows": len(report), "zip_rows": len(original), "same_keys": len(common),
        "matched_exact_key_fei_name": matches, "legacy_only_keys": len(report.keys() - original.keys()),
        "zip_only_keys": len(original.keys() - report.keys()), "shared_key_identity_differences": len(common) - matches,
    }


def build(date, control_raw, fetch=request):
    # Verify publisher's advertised report controls before querying any country bins.
    inputs = {}
    for label, url in (("legacy_intro", INTRO), ("legacy_ui_script", PUBLIC_SCRIPT), ("advertised_archive", MISSING)):
        meta, raw = fetch(url)
        inputs[label] = {"url": url, **meta}
        if label == "legacy_intro":
            if meta["http_status"] != 200 or raw is None or b"Import_Refusal_2019-2023.zip" not in raw:
                raise ValueError("legacy page no longer documents the advertised archive")
        elif label == "legacy_ui_script":
            if meta["http_status"] != 200 or raw is None or not all(x in raw for x in
                (b"facades.getCountryProductList", b"facades.selection", b"location.href='downloads/'")):
                raise ValueError("legacy script no longer documents the request shape")
        elif meta["http_status"] == 200:
            raise ValueError("advertised archive returned 200; verify file format separately before choosing a source")
    zip_rows, crc = official_control_rows(control_raw)
    checked, actual = month_report(CONTROL_MONTH, fetch)
    agreement = compare_control(actual, zip_rows)
    if agreement["matched_exact_key_fei_name"] != 42 or any(agreement[k] for k in
            ("legacy_only_keys", "zip_only_keys", "shared_key_identity_differences")):
        raise ValueError("42-line positive control failed complete key and displayed identity reconciliation")
    bins = [month_report(period, fetch)[0] for period in MONTHS]
    good = [b for b in bins if b["rows_checked"] is not None]
    return {
        "schema": "fda-legacy-refusal-report-de-1",
        "captured_on": date,
        "source_checks": inputs,
        "scope": {"country_selection": COUNTRY, "reported_country_label": LABEL, "refusal_jurisdiction": "US",
                  "first_month": MONTHS[0], "last_month": MONTHS[-1],
                  "target_exact_fei": FEI, "target_exact_reported_name": NAME, "identity_source": FEI_SOURCE,
                  "rule": "exact FEI and case-insensitive same displayed name; no aliases"},
        "positive_control": {
            "report": checked, "official_zip": {"url": CONTROL_URL, "member": CONTROL_MEMBER,
               "sha256": hash_bytes(control_raw), "bytes": len(control_raw), "member_crc32": crc},
            **agreement,
        },
        "report_bins": bins,
        "counts": {
            "attempted": len(bins), "reconciled": len(good), "unknown": len(bins) - len(good),
            "report_rows_checked": sum(b["rows_checked"] for b in good),
            "scoped_exact_report_line_matches": sum(len(b["exact_matches"]) for b in good),
            "same_fei_different_name_rows_not_matched": sum(b["same_fei_different_name"] for b in good),
        },
        "limits": [
            "FDA legacy visible monthly Germany report results only, not a national original ZIP replacement",
            "Reported manufacturer scope is not a country of origin, physical site, relationship or customs role",
            "Refusal records are not shipment counts, importer-of-record data, product proof or rates",
            "Unavailable months are unknown; no match in checked bins is not a company-wide zero",
        ],
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--captured-on", required=True, help="UTC date of actual retrieval, YYYY-MM-DD")
    ap.add_argument("--control-zip", type=Path, help="Exact pinned official control bytes, if already acquired")
    ap.add_argument("--output", required=True, type=Path)
    args = ap.parse_args()
    datetime.strptime(args.captured_on, "%Y-%m-%d")
    if args.control_zip:
        raw = args.control_zip.read_bytes()
    else:
        control, raw = request(CONTROL_URL)
        if control["http_status"] != 200 or raw is None:
            raise SystemExit("Official control archive not available; no report receipt emitted")
    args.output.write_bytes(canonical_json(build(args.captured_on, raw)))


if __name__ == "__main__":
    main()
