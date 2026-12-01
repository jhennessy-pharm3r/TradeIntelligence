"""Fetch a bounded sample of official source bytes and emit a hash receipt (no raw redistribution)."""
import hashlib
import html
import json
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from urllib.parse import urlparse
from urllib.request import Request, urlopen

from validate import HOSTS, PATH

PROBES = {
    "stago-history-us": ("american bioproducts", "1985", "2000"),
    "fda-k852848": ("k852848", "american bioproducts", "jefferson"),
    "fda-k942117": ("k942117", "american bioproducts", "century dr"),
    "fda-z2473-2025": ("z-2473-2025", "2245451", "5 century dr"),
    "stago-rd": ("lehbrinksweg 59", "lemgo"),
    "stago-manufacturing": ("clarkston", "tianjin", "taverny"),
    "stago-logistics": ("mount olive", "330 waterloo valley road"),
    "fr-taverny-00078": ("30515140900078", "constantin pecqueur"),
    "sec-trinity-2013": ("biopool us", "coagulation", "bray"),
    "sd-aggregometer": ("network of distributors", "diagnostica stago"),
    "vn-declaration-632785": ("35.26-stg/mg", "00801", "tcoag deutschland"),
    "vn-declaration-651213": ("27.26-stg/mg", "58832", "sd innovation"),
    "vn-declaration-651212": ("28.26-stg/mg", "58833", "sd innovation"),
}

def load(doc):
    checked = datetime.now(timezone.utc).isoformat(timespec="seconds")
    info = {"document_id": doc["id"], "checked_at_utc": checked, "source_url": doc["url"]}
    try:
        req = Request(doc["url"], headers={"User-Agent": "Pharm3r Public Evidence Review/0.1"})
        with urlopen(req, timeout=12) as response:
            if urlparse(response.url).hostname not in HOSTS:
                return {**info, "status": "blocked", "detail": "redirect outside source allowlist"}
            raw = response.read(8_000_001)
            if len(raw) > 8_000_000:
                return {**info, "status": "blocked", "detail": "source exceeds sample size cap"}
            payload = raw.decode(response.headers.get_content_charset() or "utf-8", errors="replace")
            text = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", payload)).casefold().split())
            missing = [check for check in PROBES[doc["id"]] if check not in text]
            return {**info, "status": "marker_mismatch" if missing else "marker_matched",
                    "missing_markers": missing, "http_status": response.status,
                    "sha256": hashlib.sha256(raw).hexdigest(), "response_bytes": len(raw)}
    except OSError as exc:
        return {**info, "status": "blocked", "detail": str(exc)}

if __name__ == "__main__":
    sources = [r for r in json.loads(PATH.read_text())["source_documents"] if r["id"] in PROBES]
    with ThreadPoolExecutor(max_workers=6) as pool:
        print(json.dumps({"scope": "Source byte/marker probe, not semantic recertification",
                          "results": list(pool.map(load, sources))}, indent=2, ensure_ascii=False))
