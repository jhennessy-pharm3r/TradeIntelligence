"""Recheck exact prior original bytes and emit minimized candidate page locators.
No raw PDF/text, screenshots, inferred material roles, or runtime admission.
"""
import argparse
import datetime
import hashlib
import importlib.util
import json
import pathlib
import re
import subprocess
import time
import urllib.error

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("kit_capture", HERE / "capture-biocytex-kit-documents.py")
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
REQUEST = m.ROOT / "docs/audits/biocytex-exact-page-witness-request-2026-12-07.json"
PIN = "4fec45be6b5db493e05c6ee9b88949689a8a33c3"
SCOPE = "Exact original-byte and controlled term page witnesses only; all observations held, no semantic role, identity, rights, or runtime admission."
# Curated search vocabulary, NOT assertions or extracted text. A page hit
# does not imply that the term identifies a constituent, species or product.
TERMS = {
    "antibody": r"\b(?:antibod(?:y|ies)|immunoglobulin(?:s)?|IgG)\b",
    "mouse": r"\b(?:mouse|murine|mice)\b",
    "human": r"\bhuman\b",
    "bovine": r"\b(?:bovine|cattle)\b",
    "albumin": r"\b(?:albumin|BSA)\b",
    "fluorescein": r"\b(?:FITC|fluorescein)\b",
    "phycoerythrin": r"\b(?:PE|phycoerythrin)\b",
    "azide": r"\b(?:sodium\s+azide|azide)\b",
    "paraformaldehyde": r"\bparaformaldehyde\b",
    "heparin": r"\bheparin\b",
    "edta": r"\bEDTA\b",
    "pge1": r"\b(?:PGE\s*1|prostaglandin\s*E\s*1)\b",
    "adp": r"\b(?:ADP|adenosine\s+diphosphate)\b",
    "isothiazolinone": r"\b(?:isothiazol(?:in)?one|isothiazol[-\s]*3[-\s]*one)",
    "peroxidase": r"\bperoxidase\b",
    "tmb": r"\b(?:TMB|tetramethylbenzidine)\b",
    "factor-vii": r"\b(?:factor|f)\s*VII\b",
    "factor-x": r"\b(?:factor|f)\s*X\b",
    "factor-xa": r"\b(?:factor|f)\s*Xa\b",
    "tissue-factor": r"\btissue\s+factor\b",
    "vasp": r"\bVASP\b",
    "p2y12": r"\bP2Y\s*12\b",
}
SECTIONS = {
    "reagent-or-component": r"^\s*(?:\d+(?:[.)]|\s)\s*)?(?:reagents?(?:\s+provided)?|components?|kit\s+contents|composition)\b",
    "sample-or-specimen": r"^\s*(?:\d+(?:[.)]|\s)\s*)?(?:specimen|sample|blood\s+collection)\b",
    "principle-or-use": r"^\s*(?:\d+(?:[.)]|\s)\s*)?(?:principle|intended\s+use|introduction)\b",
    "warning-or-safety": r"^\s*(?:\d+(?:[.)]|\s)\s*)?(?:warning|precaution|safety|hazard)\b",
}
def selection(ledger):
    rows = [r for r in ledger["rows"] if "review" in r or
            re.search(r"EN_Package%23insert%23CD105(?:[-_])", r["url"], re.I)]
    if len(ledger["rows"]) != 119 or len(rows) != 6 or len({r["originalFingerprint"] for r in rows}) != 6:
        raise ValueError("unexpected prior cohort")
    if any(not m.allowed(r["url"]) or not r["refs"] or
           not re.fullmatch(r"[0-9a-f]{64}", r["originalFingerprint"]) or
           not 1 <= r["originalPages"] <= m.MAX_PAGES for r in rows):
        raise ValueError("invalid pinned row")
    return [{"url": r["url"], "refs": r["refs"], "expectedSha256": r["originalFingerprint"],
             "expectedPages": r["originalPages"], "previousContextReview": "review" in r} for r in rows]

def request():
    q = json.loads(REQUEST.read_text(encoding="utf-8"))
    if q["reviewLedger"]["gitBlob"] != PIN or not 30 <= q["budgetSeconds"] <= 150:
        raise ValueError("unexpected review pin or budget")
    ledger = m.load_pin(q["reviewLedger"])
    if q["documents"] != selection(ledger):
        raise ValueError("request differs from prior review cohort")
    return q

def page_witnesses(text, pages, refs):
    result = m.analyze_text(text, pages, refs)
    parts = text.split("\f")
    if parts and not parts[-1].strip():
        parts.pop()
    result["termPageCandidates"] = {
        key: hits for key, pattern in TERMS.items()
        if (hits := [i for i, p in enumerate(parts, 1) if re.search(pattern, p, re.I)])
    }
    result["headingPageCandidates"] = {
        key: hits for key, pattern in SECTIONS.items()
        if (hits := [i for i, p in enumerate(parts, 1) if re.search(pattern, p, re.I | re.M)])
    }
    return result

def inspect_matched(data, row, deadline):
    digest = hashlib.sha256(data).hexdigest()
    if digest != row["expectedSha256"]:
        return {"status": "held_original_changed", "observedSha256": digest, "bytes": len(data)}
    info = subprocess.run(["pdfinfo", "-"], input=data, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                          check=True, timeout=min(15, m.remaining(deadline))).stdout.decode("utf-8", errors="replace")
    count = re.search(r"^Pages:\s+([0-9]+)\s*$", info, re.M)
    if not count or int(count.group(1)) != row["expectedPages"]:
        return {"status": "held_page_count_mismatch", "observedSha256": digest, "bytes": len(data)}
    raw = subprocess.run(["pdftotext", "-layout", "-enc", "UTF-8", "-", "-"], input=data,
                         stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, check=True,
                         timeout=min(25, m.remaining(deadline))).stdout
    if len(raw) > m.MAX_TEXT:
        raise ValueError("extraction output exceeds budget")
    result = page_witnesses(raw.decode("utf-8"), int(count.group(1)), row["refs"])
    return {"status": "held_exact_original_page_witnesses", "observedSha256": digest, "bytes": len(data), **result}

def summarize(rows):
    return {"requested": len(rows),
            "exactOriginalPageWitnesses": sum(r["status"] == "held_exact_original_page_witnesses" for r in rows),
            "changedOriginal": sum(r["status"] == "held_original_changed" for r in rows),
            "unattempted": sum(r["status"] == "held_unattempted" for r in rows),
            "termPageCandidates": sum(sum(len(v) for v in r.get("termPageCandidates", {}).values()) for r in rows),
            "runtimeAdmissions": 0}

def timestamp(value):
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z", value):
        raise ValueError("invalid UTC receipt timestamp")
    return datetime.datetime.fromisoformat(value.replace("Z", "+00:00"))

def require_keys(value, keys, label):
    if not isinstance(value, dict) or set(value) != set(keys):
        raise ValueError("unexpected " + label + " fields")

def validate(report, q):
    require_keys(report, {"scope", "reviewLedger", "status", "rows", "summary", "stopReason"}, "report")
    if report["scope"] != SCOPE or report["reviewLedger"] != q["reviewLedger"] or report["status"] != "complete":
        raise ValueError("receipt scope or state")
    if report["stopReason"] not in ("cohort_attempted", "budget", "publisher_rate_limit"):
        raise ValueError("stop reason")
    expected = q["documents"]
    rows = report["rows"]
    if not isinstance(rows, list) or len(rows) != len(expected):
        raise ValueError("denominator")
    unattempted = False
    rate_limited = False
    previous_attempt = None
    fields = {"pageCount", "textPages", "referenceWitnesses", "termPageCandidates", "headingPageCandidates"}
    provenance = {"retrievedAtUtc", "finalUrl", "observedSha256", "bytes"}
    acquired = {"held_original_changed", "held_page_count_mismatch", "held_exact_original_page_witnesses", "held_parse_failed"}
    for r, target in zip(rows, expected):
        if not isinstance(r, dict) or any(type(r.get(k)) is not type(v) or r[k] != v for k, v in target.items()):
            raise ValueError("row identity")
        status = r["status"]
        if status not in acquired | {"held_unattempted", "held_original_unavailable"}:
            raise ValueError("invalid row status")
        required = set(target) | {"status"}
        optional = set()
        if status == "held_unattempted":
            unattempted = True
        else:
            if unattempted or rate_limited:
                raise ValueError("attempt ordering")
            required.add("attemptedAtUtc")
            attempted = timestamp(r.get("attemptedAtUtc"))
            if previous_attempt is not None and attempted < previous_attempt:
                raise ValueError("attempt timestamp ordering")
            previous_attempt = attempted
        if status in acquired:
            required |= provenance
            if not m.allowed(r.get("finalUrl")) or timestamp(r.get("retrievedAtUtc")) < attempted:
                raise ValueError("invalid retrieval provenance")
            if type(r.get("bytes")) is not int or not 0 < r["bytes"] <= m.MAX_BYTES:
                raise ValueError("invalid original length")
            digest = r.get("observedSha256")
            if not isinstance(digest, str) or not re.fullmatch(r"[0-9a-f]{64}", digest):
                raise ValueError("invalid original fingerprint")
            if (digest != target["expectedSha256"]) != (status == "held_original_changed"):
                raise ValueError("original fingerprint contradicts disposition")
        if status == "held_exact_original_page_witnesses":
            required |= fields
            if (type(r.get("pageCount")) is not int or r["pageCount"] != target["expectedPages"]
                    or type(r.get("textPages")) is not int or not 0 <= r["textPages"] <= r["pageCount"]):
                raise ValueError("exact original/page count")
            witnesses = r.get("referenceWitnesses")
            if not isinstance(witnesses, list) or len(witnesses) != len(target["refs"]):
                raise ValueError("reference scope")
            page_sets = []
            for w, ref in zip(witnesses, target["refs"]):
                require_keys(w, {"ref", "tokenPages", "labelCandidatePages"}, "reference witness")
                if w["ref"] != ref:
                    raise ValueError("reference scope")
                page_sets.extend((w["tokenPages"], w["labelCandidatePages"]))
            for name, vocab in (("termPageCandidates", TERMS), ("headingPageCandidates", SECTIONS)):
                candidates = r.get(name)
                if not isinstance(candidates, dict) or not set(candidates) <= set(vocab):
                    raise ValueError("non-vocabulary output")
                if any(not isinstance(pages, list) or not pages for pages in candidates.values()):
                    raise ValueError("empty or malformed candidate")
                page_sets.extend(candidates.values())
            for pages in page_sets:
                if (not isinstance(pages, list) or any(type(p) is not int or not 1 <= p <= r["pageCount"] for p in pages)
                        or pages != sorted(set(pages))):
                    raise ValueError("invalid page locator")
            for w in witnesses:
                if not set(w["labelCandidatePages"]) <= set(w["tokenPages"]):
                    raise ValueError("label witness without token")
        if status in {"held_original_unavailable", "held_parse_failed"}:
            optional.add("errorType")
            if "errorType" in r and (not isinstance(r["errorType"], str) or not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]{0,63}", r["errorType"])):
                raise ValueError("invalid error type")
        if status == "held_original_unavailable":
            optional.add("httpStatus")
            if "httpStatus" in r:
                if type(r["httpStatus"]) is not int or not 400 <= r["httpStatus"] <= 599 or r.get("errorType") != "HTTPError":
                    raise ValueError("invalid HTTP failure")
                rate_limited = r["httpStatus"] == 429
        if not required <= set(r) or not set(r) <= required | optional:
            raise ValueError("unexpected or missing state-specific row fields")
    if rate_limited != (report["stopReason"] == "publisher_rate_limit") or (unattempted and report["stopReason"] == "cohort_attempted"):
        raise ValueError("inconsistent stopping state")
    summary = summarize(rows)
    require_keys(report["summary"], summary, "summary")
    if any(type(report["summary"][k]) is not int or report["summary"][k] != v for k, v in summary.items()):
        raise ValueError("summary mismatch")
    return summary

def run(q, output):
    report = {"scope": SCOPE, "reviewLedger": q["reviewLedger"], "status": "in_progress",
              "rows": [{**r, "status": "held_unattempted"} for r in q["documents"]]}
    deadline = time.monotonic() + q["budgetSeconds"]
    def save():
        report["summary"] = summarize(report["rows"])
        output.parent.mkdir(parents=True, exist_ok=True)
        tmp = output.with_suffix(".tmp")
        tmp.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
        tmp.replace(output)
    save()
    for row in report["rows"]:
        if time.monotonic() + 10 >= deadline:
            report["stopReason"] = "budget"; break
        time.sleep(.75)
        row.update(status="held_original_unavailable", attemptedAtUtc=m.utc())
        save()
        try:
            final, data, captured = m.retrieve(row["url"], deadline)
            row.update(finalUrl=final, retrievedAtUtc=captured, observedSha256=hashlib.sha256(data).hexdigest(), bytes=len(data))
            row["status"] = "held_parse_failed"
            row.update(inspect_matched(data, row, deadline))
        except m.BudgetStop:
            report["stopReason"] = "budget"; break
        except Exception as exc:
            row["errorType"] = type(exc).__name__
            if isinstance(exc, urllib.error.HTTPError):
                row["httpStatus"] = exc.code
                if exc.code == 429:
                    report["stopReason"] = "publisher_rate_limit"; break
        save()
    report.update(status="complete")
    report.setdefault("stopReason", "cohort_attempted")
    report["summary"] = summarize(report["rows"])
    validate(report, q)
    save()
    return report["summary"]

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--output", type=pathlib.Path)
    group.add_argument("--validate-receipt", type=pathlib.Path)
    args = parser.parse_args()
    q = request()
    print(json.dumps(run(q, args.output) if args.output else validate(json.loads(args.validate_receipt.read_text(encoding="utf-8")), q)))
