"""Public-source receipt only. Does not bundle or publish original documents."""
import argparse
import concurrent.futures
import hashlib
import html
import json
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import urldefrag
import unicodedata

PLAN = Path(__file__).with_name("observations.json")


def require(condition, description):
    if not condition:
        raise ValueError(description)


def canon(s):
    return " ".join(unicodedata.normalize("NFC", s).split())


def read_page(path, page):
    return subprocess.check_output(
        ["pdftotext", "-layout", "-f", str(page), "-l", str(page), str(path), "-"],
        text=True, encoding="utf-8", timeout=25,
    )


def verify_sfda_row(page_text, claim, check):
    e = claim["marketEvidence"]
    lines = page_text.splitlines()
    require(any("Authorized Representative" in row and "/Importer" in next_row
                for row, next_row in zip(lines, lines[1:])), "combined column not found")
    fields = [str(e["alertNumber"]), claim["originalId"], e["productAsListed"],
              e["manufacturerAsListed"], check["entityLines"][0]]
    expected = re.compile(r"^" + r"\s+".join(map(re.escape, fields)) + r"\s+https://")
    matches = [i for i, line in enumerate(lines) if expected.search(canon(line))]
    require(len(matches) == 1, "expected precisely one exact notice row")
    i = matches[0]
    # Confirm the wrapped name is in this row (no spill into adjacent alerts).
    require(i + 1 < len(lines) and canon(lines[i + 1]).startswith(check["entityLines"][1] + " "),
            "entity continuation did not match the selected row")
    require(" ".join(check["entityLines"]) == e["entityAsListed"], "projection name does not match source")


def normalized_html(data):
    return re.sub(rb'class="js-view-dom-id-[a-f0-9]{64}"',
                  b'class="js-view-dom-id-<dynamic>"', data)


def verify_source(path, source, check, claims, allow_html_token_drift=False):
    original = path.read_bytes()
    digest = hashlib.sha256(original).hexdigest()
    exact = len(original) == check["bytes"] and digest == source["sha256"]
    match = "original-bytes"
    if check["kind"] == "html":
        normalized = hashlib.sha256(normalized_html(original)).hexdigest()
        require(normalized == check["normalizedSha256"], "normalized HTML byte mismatch: "+digest)
        if not exact and len(original) == check["bytes"] and allow_html_token_drift:
            match = "dynamic DOM class token only"
        else:
            require(exact, "byte length/digest mismatch: "+digest)
    else:
        require(exact, "byte length/digest mismatch: "+digest)
    if check["kind"] == "html":
        paragraphs = [canon(html.unescape(re.sub("<[^>]*>", "", p)))
                      for p in re.findall(r"<p\b[^>]*>(.*?)</p>", original.decode("utf-8"), flags=re.S)]
        require(any("distribütörü olan Albio A.Ş." in p
                    and "2016 yılından bu yana Türkiye’de varlığını doğrudan çalışma" in p
                    for p in paragraphs), "expected history paragraph not found")
        require(len(claims) == 2, "unexpected HTML projection size")
    else:
        require(original.startswith(b"%PDF-"), "not a PDF")
        front = canon(read_page(path, 1))
        require(len(claims) == 1, "expected one scoped row for the source PDF")
        claim = claims[0]
        if check["kind"] == "annex":
            page = canon(read_page(path, 4))
            require("Aralık 2017" in front and
                    ("iştiraki " + claim["marketEvidence"]["subject"]) in page and "GİRİŞ" in page,
                    "historical annex edition or subsidiary passage not found")
        elif check["kind"] == "sfda":
            e = claim["marketEvidence"]
            require("Report Reference: "+e["report"] in front and
                    "Publish date: "+check["publishMarker"] in front,
                    "report reference or published date not found on cover")
            verify_sfda_row(read_page(path, check["page"]), claim, check)
        else:
            raise ValueError("unsupported source type")
    return {"sourceId": source["id"], "bytes": len(original), "sha256": digest,
            "match": match, "matchingClaims": [c["id"] for c in claims]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir", type=Path, help="verify existing exact files (names in observations.json)")
    args = parser.parse_args()
    plan = json.loads(PLAN.read_text())
    checks = {x["sourceId"]: x for x in plan["checks"]}
    with tempfile.TemporaryDirectory(prefix="stago-bh-originals-") as tmp:
        def run(source):
            check = checks[source["id"]]
            path = (args.input_dir or Path(tmp)) / check["file"]
            if not args.input_dir:
                subprocess.run(["curl", "--fail", "--silent", "--show-error", "--max-time", "45",
                                "--output", str(path), urldefrag(source["url"])[0]], check=True)
            claims = [c for c in plan["claims"] if c["sourceId"] == source["id"]]
            return verify_source(path, source, check, claims, allow_html_token_drift=not args.input_dir)

        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            jobs = [(source["id"], pool.submit(run, source)) for source in plan["sources"]]
            good, blocked = [], []
            for source_id, job in jobs:
                try:
                    good.append(job.result())
                except (ValueError, OSError, subprocess.SubprocessError) as exc:
                    blocked.append({"sourceId": source_id, "reason": str(exc)})
    print(json.dumps({"verified": good, "blocked": blocked}, indent=2))
    return int(bool(blocked))


if __name__ == "__main__":
    raise SystemExit(main())
