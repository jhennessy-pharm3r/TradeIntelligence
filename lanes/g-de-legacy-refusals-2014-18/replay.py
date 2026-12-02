"""Verify a separate 2014–18 Germany-selected legacy refusal report vintage."""
import argparse
import csv
from datetime import date, datetime
from hashlib import sha256
import importlib.util
from io import BytesIO, TextIOWrapper
from pathlib import Path
from time import sleep
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener
from zipfile import ZipFile

PARSER_PATH = Path(__file__).resolve().parents[1] / "g-de-legacy-refusals" / "replay.py"
SPEC = importlib.util.spec_from_file_location("legacy_germany_report", PARSER_PATH)
legacy = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(legacy)
MISSING = legacy.BASE + "downloads/Import_Refusal_2014-2018.zip"
CONTROL_URL = ("https://www.accessdata.fda.gov/scripts/importrefusals/"
               "downloads/Import_Refusal_2011-2013.zip")
CONTROL_MEMBER = "REFUSAL_ENTRY_2011_2013.csv"
CONTROL_SHA256 = "5fa927c5e8702772b4584495c75685081f58175697f705e49e90539a01f05638"
CONTROL_LENGTH = 6584413
CONTROL_CRC32 = "251dadc5"
CONTROL_MONTH = "2013-12"
MONTHS = tuple(f"{y}-{m:02d}" for y in range(2014, 2019) for m in range(1, 13))


class AccessDenied(RuntimeError):
    """Do not retry via another endpoint or convert a denial into an empty result."""


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *_args, **_kwargs):
        return None


def public_fetch(url, params=None, opener=None):
    if url not in (legacy.INTRO, legacy.PUBLIC_SCRIPT, legacy.REPORT, MISSING, CONTROL_URL):
        raise ValueError("Unexpected report destination")
    if (params is not None) != (url == legacy.REPORT):
        raise ValueError("Unexpected form destination or method")
    payload = None if params is None else urlencode(params).encode("ascii")
    method = "GET" if payload is None else "POST"
    open_url = opener or build_opener(NoRedirect()).open
    sleep(0.75)
    try:
        try:
            response = open_url(Request(url, data=payload, method=method), timeout=22)
        except HTTPError as error:
            response = error
        with response:
            if response.code in (401, 403, 429) or response.headers.get("x-openai-site-blocked"):
                raise AccessDenied("Public source access denied or throttled; stop without retry")
            meta = {"http_status": response.code, "method": method,
                    "content_type": response.headers.get_content_type()}
            body = response.read(legacy.CAP + 1)
            if response.geturl() != url or 300 <= response.code < 400 or len(body) > legacy.CAP:
                return {**meta, "read_state": "unexpected_redirect_or_size"}, None
            return {**meta, "bytes": len(body), "sha256": legacy.hash_bytes(body)}, body
    except (OSError, URLError):
        return {"http_status": None, "method": method, "read_state": "transport_error"}, None


def control_rows(raw):
    if len(raw) != CONTROL_LENGTH or legacy.hash_bytes(raw) != CONTROL_SHA256:
        raise ValueError("Official boundary control differs from pinned original")
    out = {}
    with ZipFile(BytesIO(raw)) as archive, archive.open(CONTROL_MEMBER) as member:
        if f"{archive.getinfo(CONTROL_MEMBER).CRC:08x}" != CONTROL_CRC32:
            raise ValueError("Wrong boundary control member CRC32")
        reader = csv.DictReader(TextIOWrapper(member, encoding="utf-8-sig", newline=""))
        for row in reader:
            if row["ISO_CNTRY_CODE"].strip() != legacy.COUNTRY:
                continue
            day = datetime.strptime(row["REFUSAL_DATE"].strip(), "%d-%b-%y").date().isoformat()
            if day[:7] != CONTROL_MONTH:
                continue
            key = tuple(row[k].strip() for k in ("ENTRY_NUM", "RFRNC_DOC_ID", "LINE_NUM",
                                                 "LINE_SFX_ID")) + (day,)
            if not all(key[:3]) or key in out:
                raise ValueError("Invalid or duplicated original control key")
            out[key] = (row["MFG_FIRM_FEI_NUM"].strip(), row["LGL_NAME"].strip())
    return out


def require_control(report, original):
    stats = legacy.compare_control(report, original)
    if (stats["matched_exact_key_fei_name"] != 44 or any(stats[key] for key in
            ("legacy_only_keys", "zip_only_keys", "shared_key_identity_differences"))):
        raise ValueError("44-line boundary control failed full key and displayed identity reconciliation")
    return stats


def totals(bins):
    good = [record for record in bins if record["rows_checked"] is not None]
    return {
        "attempted": len(bins), "reconciled": len(good), "unknown": len(bins)-len(good),
        "screened_report_rows": sum(b["rows_checked"] for b in good) if good else None,
        "exact_matches_in_screened_rows": sum(len(b["exact_matches"]) for b in good) if good else None,
        "same_fei_different_name_in_screened_rows": (
            sum(b["same_fei_different_name"] for b in good) if good else None),
    }


def build(captured_on, control_raw, fetch=public_fetch, on_month=lambda _value: None):
    if date.fromisoformat(captured_on).isoformat() != captured_on:
        raise ValueError("Require an actual YYYY-MM-DD capture date")
    inputs = {}
    for label, url in (("legacy_intro", legacy.INTRO), ("public_legacy_script", legacy.PUBLIC_SCRIPT),
                       ("advertised_archive", MISSING)):
        meta, raw = fetch(url)
        inputs[label] = {"url": url, **meta}
        if label == "legacy_intro" and (
                meta["http_status"] != 200 or raw is None or b"Import_Refusal_2014-2018.zip" not in raw):
            raise ValueError("Publisher no longer advertises this exact source")
        if label == "public_legacy_script" and (
                meta["http_status"] != 200 or raw is None or not all(token in raw for token in
                    (b"facades.getCountryProductList", b"facades.selection", b"location.href='downloads/'"))):
            raise ValueError("Publisher form contract changed")
        if label == "advertised_archive" and (
                meta["http_status"] != 404 or meta.get("content_type") != "text/html" or raw is None):
            raise ValueError("Advertised ZIP no longer returns the reviewed HTTP 404 HTML; review source")
    original = control_rows(control_raw)
    control, selected = legacy.month_report(CONTROL_MONTH, fetch)
    stats = require_control(selected, original)
    bins = []
    for period in MONTHS:
        record, _ = legacy.month_report(period, fetch)
        bins.append(record)
        on_month(record)
    if not any(record["rows_checked"] for record in bins):
        raise ValueError("No substantive scoped report result to publish")
    by_year = {str(year): totals([b for b in bins if b["period"].startswith(str(year) + "-")])
               for year in range(2014, 2019)}
    return {
        "schema": "fda-legacy-refusal-report-de-2014-18-1", "captured_on": captured_on,
        "parser_sha256": sha256(PARSER_PATH.read_bytes()).hexdigest(), "source_checks": inputs,
        "scope": {"country_selection": legacy.COUNTRY, "reported_country_label": legacy.LABEL,
                  "refusal_jurisdiction": "US", "first_month": MONTHS[0], "last_month": MONTHS[-1],
                  "target_exact_fei": legacy.FEI, "target_exact_reported_name": legacy.NAME,
                  "identity_source": legacy.FEI_SOURCE,
                  "screen": "exact FEI and case-insensitive same displayed name; no aliases"},
        "positive_control": {"legacy_report": control, "zip": {
            "url": CONTROL_URL, "bytes": CONTROL_LENGTH, "sha256": CONTROL_SHA256,
            "member": CONTROL_MEMBER, "member_crc32": CONTROL_CRC32}, **stats},
        "counts": totals(bins), "years": by_year, "report_bins": bins,
        "limits": [
            "Germany-selected legacy visible report rows only; not the missing national archive",
            "Refusal lines are not shipments, importer-of-record evidence, routes, product or rate data",
            "No match within screened rows is not a company-wide zero; missing or malformed bins are unknown",
        ],
    }


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--captured-on", required=True)
    cli.add_argument("--control-zip", type=Path, required=True, help="Exact #5 official control bytes")
    cli.add_argument("--output", required=True, type=Path)
    cli.add_argument("--progress", action="store_true")
    args = cli.parse_args()
    with args.control_zip.open("rb") as file:
        raw = file.read(CONTROL_LENGTH + 1)
    report = build(args.captured_on, raw,
                   on_month=lambda row: print(row["period"], row["state"], row["rows_checked"], flush=True)
                   if args.progress else None)
    args.output.write_bytes(legacy.canonical_json(report))


if __name__ == "__main__":
    main()
