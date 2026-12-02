#!/usr/bin/env python3
"""Verify fixed, public Pharmac bibliographic metadata only from retained HTML."""
from hashlib import sha256
from html import unescape
from pathlib import Path
from urllib.parse import urlsplit
import argparse
import datetime as dt
import json
import re

RECEIPT = Path(__file__).with_name("receipt.json")


def verify(condition, label):
    if not condition:
        raise ValueError(label)


def visible(html):
    html = re.sub(r"<(script|style)\b[^>]*>.*?</\1>", " ", html, flags=re.I | re.S)
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", html)))


def human(date):
    x = dt.date.fromisoformat(date)
    return f"{x.day} {x.strftime('%B')} {x.year}"


def read(directory, pin):
    url = urlsplit(pin["url"])
    verify(url.scheme == "https" and url.netloc == "www.pharmac.govt.nz" and not url.query and not url.fragment,
           "unexpected source host")
    data = (directory / pin["file"]).read_bytes()
    verify(len(data) == pin["bytes"] and sha256(data).hexdigest() == pin["sha256"],
           f"original length/digest mismatch: {pin['file']}")
    return data.decode("utf-8")


def verify_metadata(proposal_html, decision_html, rights_html, receipt):
    proposal, decision = receipt["proposal"], receipt["decision"]
    verify(receipt["sourceGrain"] == "Two stages of one issuer-linked listing agreement process", "source grain changed")
    verify(proposal["roleAsReported"] == "Supplier named in the proposed national listing agreement" and
           decision["roleAsReported"] == "Supplier named in the announced national listing agreement amendment",
           "receipt role scope")
    for row, html, prefix, section in [
        (proposal, proposal_html, "Proposal", "What would the effect be?"),
        (decision, decision_html, "Decision", "What we’re doing"),
    ]:
        text = visible(html)
        verify(f'<h1>{prefix} to list medical devices supplied by {row["supplierAsNamed"]}</h1>' in html,
               f"{prefix}: source supplier label")
        verify(f'datetime="{row["pageDate"]}" class="date-large">{human(row["pageDate"])}</time>' in html,
               f"{prefix}: labelled page date")
        verify(f'Last updated: {human(row["footerDate"])}' in text, f"{prefix}: footer date")
        verify(section in text, f"{prefix}: locator")
        verify(row["nonExclusiveAsReported"] is True and ("not for sole supply" in text or "not be for sole supply" in text),
               f"{prefix}: non-exclusive scope")
    proposal_text, decision_text = visible(proposal_html), visible(decision_html)
    verify(f"Consultation closes at 4 pm on Thursday, {human(proposal['consultationClosingDate'])}" in proposal_text,
           "consultation closing date")
    verify(f"From {human(proposal['proposedListingDate'])}" in proposal_text, "proposed date only")
    verify(f"Part III of Section H of the Pharmaceutical Schedule from {human(decision['listingDateAsAnnounced'])}" in decision_text,
           "original announced listing date")
    verify("Any changes to the original proposal?" in decision_text and
           f'href="{urlsplit(proposal["source"]["url"]).path}"' in decision_html and
           f'dated {human(proposal["pageDate"])}' in decision_text, "explicit proposal link")
    verify("approval of a listing agreement amendment with " + decision["supplierAsNamed"] in decision_text,
           "final role scope")
    verify("proposed national agreement" in proposal_text, "proposal role scope")
    rights = visible(rights_html)
    verify(f'href="{receipt["licence"]["url"]}"' in rights_html and
           "Attribution (CC-BY) 4.0 International Licence" in rights and
           "copyrighted by a third party" in rights, "issuer attribution and third-party exclusions")


def replay(directory, receipt=None):
    receipt = receipt if receipt is not None else json.loads(RECEIPT.read_text())
    pins = [receipt["proposal"]["source"], receipt["decision"]["source"], receipt["licence"]["source"]]
    verify_metadata(*(read(directory, p) for p in pins), receipt)
    return {"originalsVerified": 3, "administrativeNotices": 2, "listingProcesses": 1}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("originals", type=Path)
    print(json.dumps(replay(parser.parse_args().originals), sort_keys=True))
