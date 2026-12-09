"""Bounded recheck of an existing public lookup; no document bodies are retained."""
from datetime import datetime, timezone
from hashlib import sha256
from html.parser import HTMLParser
from http.cookiejar import CookieJar
from urllib.parse import urlencode, urljoin, urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler, HTTPCookieProcessor
from urllib.error import HTTPError, URLError
import argparse
import json

PORTAL = "https://ifu.stago.com/detail/"
ACTION = "https://mypersonal.stago.com/"
COUNTRY = "pickARegion"
REF = "tx_sanotices_pi1[search]"
SUBMIT = "tx_sanotices_pi1[valider]"
SELECTOR = "00741"  # historical ordinary accessory control, not a material claim
MAX_BYTES = 4 * 1024 * 1024

class BlockRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

class FormParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.forms, self.current, self.select, self.option = [], None, None, None
        self.pdf_links = set()
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and a.get("href"):
            u = urlsplit(urljoin(ACTION, a["href"]))
            if u.scheme == "https" and u.path.lower().endswith(".pdf"):
                self.pdf_links.add(a["href"])
        if tag == "form":
            self.current = {"attrs": a, "fields": [], "countries": []}
            self.forms.append(self.current)
        if self.current is None:
            return
        if tag in ("input", "button", "select") and "disabled" not in a:
            self.current["fields"].append((tag, a))
        if tag == "select":
            self.select = a.get("name")
        if tag == "option" and self.select == COUNTRY and "disabled" not in a:
            self.option = [a.get("value"), ""]
    def handle_data(self, data):
        if self.option is not None:
            self.option[1] += data
    def handle_endtag(self, tag):
        if tag == "option" and self.option is not None and self.current is not None:
            self.current["countries"].append(self.option)
            self.option = None
        if tag == "select":
            self.select = None
        if tag == "form":
            self.current = self.select = self.option = None

def form_payload(body):
    parser = FormParser()
    parser.feed(body.decode("utf-8", errors="replace"))
    matching = [f for f in parser.forms
                if f["attrs"].get("method", "").lower() == "post"
                and f["attrs"].get("action") == ACTION
                and {COUNTRY, REF, SUBMIT} <= {a.get("name") for _, a in f["fields"]}]
    if len(matching) != 1:
        raise ValueError("unexpected published lookup form")
    f = matching[0]
    options = [v for v, label in f["countries"] if v and
               (v.upper() in ("US", "USA") or label.strip().casefold() in
                ("us", "usa", "united states", "united states of america"))]
    if len(set(options)) != 1:
        raise ValueError("no unique published US country option")
    payload = []
    for tag, a in f["fields"]:
        name = a.get("name")
        if not name:
            continue
        if name == COUNTRY and tag == "select":
            payload.append((name, options[0]))
        elif name == REF and tag == "input" and a.get("type", "text").lower() in ("text", "search"):
            payload.append((name, SELECTOR))
        elif name == SUBMIT and tag in ("input", "button") and a.get("type", "submit").lower() == "submit":
            payload.append((name, a.get("value", "")))
        elif tag == "input" and a.get("type", "").lower() == "hidden":
            payload.append((name, a.get("value", "")))
        else:
            raise ValueError("unexpected named form field; review before submitting")
    if any(sum(k == n for k, _ in payload) != 1 for n in (COUNTRY, REF, SUBMIT)):
        raise ValueError("ambiguous public form controls")
    return payload

def request(opener, url, payload=None):
    if url not in (PORTAL, ACTION):
        raise ValueError("unapproved endpoint")
    headers = {"User-Agent": "TradeIntelligence public document access check",
               "Accept": "text/html,application/pdf;q=0.9"}
    data = None
    if payload is not None:
        if url != ACTION:
            raise ValueError("invalid action")
        data = urlencode(payload).encode()
        headers["Content-Type"] = "application/x-www-form-urlencoded"
        headers["Referer"] = PORTAL
    req = Request(url, data=data, headers=headers)
    try:
        with opener.open(req, timeout=30) as response:
            status = response.status
            ctype = response.headers.get_content_type()
            body = response.read(MAX_BYTES + 1)
    except HTTPError as exc:
        return {"status": exc.code, "outcome": "http-error-or-redirect"}, b""
    except (URLError, TimeoutError, OSError) as exc:
        return {"outcome": "transport-error", "errorType": type(exc).__name__}, b""
    if len(body) > MAX_BYTES:
        return {"status": status, "outcome": "size-limit"}, b""
    return {"status": status, "contentType": ctype, "bytes": len(body),
            "sha256": sha256(body).hexdigest(), "outcome": "received"}, body

def probe():
    opener = build_opener(BlockRedirect(), HTTPCookieProcessor(CookieJar()))
    receipt = {"schema": "manufacturer-public-document-access-probe.v1",
               "observedAt": datetime.now(timezone.utc).isoformat(),
               "portal": PORTAL, "action": ACTION, "countrySelection": "US",
               "historicalControl": SELECTOR, "individualOriginalsVerified": 0,
               "canonicalAdmissions": 0, "reuseCleared": False, "runtimePublication": False}
    receipt["lookup"], html = request(opener, PORTAL)
    if receipt["lookup"].get("status") != 200 or not html:
        receipt["result"] = "lookup-unavailable"
        return receipt
    try:
        payload = form_payload(html)
    except ValueError as exc:
        receipt["result"] = "form-review-required"
        receipt["reason"] = str(exc)
        return receipt
    receipt["submit"], body = request(opener, ACTION, payload)
    if receipt["submit"].get("status") != 200 or not body:
        receipt["result"] = "submission-unavailable"
    elif body.startswith(b"%PDF-"):
        receipt["result"] = "pdf-response-identity-and-rights-review-required"
    elif receipt["submit"].get("contentType") == "text/html":
        p = FormParser()
        p.feed(body.decode("utf-8", errors="replace"))
        receipt["pdfLinkCount"] = len(p.pdf_links)
        receipt["result"] = "html-response-review-required"
    else:
        receipt["result"] = "response-review-required"
    return receipt

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--receipt", required=True)
    args = parser.parse_args()
    result = probe()
    # Only status, bounded hashes and aggregate counts, never body, cookies, hidden fields or raw links.
    with open(args.receipt, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, sort_keys=True)
        f.write("\n")
    print(json.dumps(result, indent=2, sort_keys=True))
