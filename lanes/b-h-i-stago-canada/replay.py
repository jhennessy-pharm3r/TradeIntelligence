"""Replay bounded public corporate statements, not marketing or site content."""
from hashlib import sha256
from html import unescape
import json
from pathlib import Path
import re
import sys

BASE = "https://webca.stago.com/en/"
COMPANY = "about-stago/stago-the-coagulation-company/"
SOURCES = {
    "history.html": (COMPANY+"stago-history/", 53865, "4e50944d8998c4ca69212c440d0eb6ab8d984bc4c7a01076eb5e1e0efbc65d18"),
    "2016-affiliate.html": ("products-services/new-products/detail/article/diagnostica-stago-announces-canadian-launch-of-its-second-max-generation-analyzer-the-sta-r-maxr/", 57077, "8a4cadff5118366eb8af0c11c00612ccd31d680f866f3499322c8d5a74fdd076"),
    "about.html": (COMPANY, 53599, "6be64c34997b4bf8a9cd9786c12f42d9e3b2bdcd71b211dac917373e1143c52b"),
}
HISTORY = "2008 – Stago Canada Ltd/Ltée established"
DATE = "July 4, 2016, Toronto, ON Canada"
PROFILE = "About Stago Canada, Ltd./Ltée."
AFFILIATE = "Stago Canada, Ltd./Ltée. is the Canadian affiliate of Diagnostica Stago, S.A.S. France"
SUBSIDIARY = "Stago Canada Ltd./Ltée is Canadian subsidiary of Diagnostica Stago, S.A.S. France"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read(root, filename):
    _, size, digest = SOURCES[filename]
    raw = (root / filename).read_bytes()
    require(len(raw) == size and sha256(raw).hexdigest() == digest, "Unreviewed original bytes: " + filename)
    return " ".join(unescape(re.sub(r"<[^>]*>", " ", raw.decode("utf8"))).split())


def verify(history, article, about):
    require(history.count(HISTORY) == 1, "Exact reported establishment milestone missing or duplicate")
    require(article.count(DATE) == 1 and article.count(PROFILE) == 1 and article.count(AFFILIATE) == 1,
            "Exact dated corporate paragraph changed")
    start = article.index(PROFILE)
    require(article.index(DATE) < start and AFFILIATE in article[start:start+450],
            "Affiliate label not at reviewed corporate locator")
    require(about.count(SUBSIDIARY) == 1, "Exact subsidiary wording missing or duplicate")
    return [
        {"source": "history.html", "precision": "year-only", "reportedYear": 2008,
         "subjectAsPrinted": "Stago Canada Ltd/Ltée", "observation": "Stago reports the Canadian company was established in 2008."},
        {"source": "2016-affiliate.html", "precision": "statement date", "statementDate": "2016-07-04",
         "subjectAsPrinted": "Stago Canada, Ltd./Ltée.", "otherPartyAsPrinted": "Diagnostica Stago, S.A.S.",
         "observation": "Stago describes the Canadian company as its French Diagnostica Stago affiliate."},
        {"source": "about.html", "precision": "undated source observed at retrieval", "capturedOn": "2026-12-02",
         "subjectAsPrinted": "Stago Canada Ltd./Ltée", "otherPartyAsPrinted": "Diagnostica Stago, S.A.S.",
         "observation": "Stago's undated company profile describes the Canadian company as a subsidiary of the French Diagnostica Stago company."},
    ]


def build(root):
    observations = verify(*(read(root, name) for name in SOURCES))
    loc = {
        "history.html": "Stago History: single 2008 company establishment bullet",
        "2016-affiliate.html": "Dated July 4, 2016 opening and corporate About Stago Canada subsection only",
        "about.html": "Company profile: one paragraph with Canadian subsidiary wording",
    }
    return {
        "schema": "stago-canada-reported-group-history-v1",
        "publisher": "Stago Canada public website (first-party)",
        "capturedOnUtc": "2026-12-02",
        "scope": "three attributed corporate statements, not independent legal registry evidence",
        "observations": observations,
        "sources": [{"source": name, "url": BASE + path, "bytes": b, "sha256": h, "locator": loc[name]}
                    for name, (path, b, h) in SOURCES.items()],
        "limits": [
            "No exact incorporation date, registered legal number, dated ownership interval or percentage, or verified continuity.",
            "The 2016 affiliate phrasing and undated subsidiary profile are different observations, not evidence of a conversion, merger or legal acquisition.",
            "Not an independent claim about current status, facility, site role, product availability, trade or an external partner.",
            "No original pages, product/medical content or personal and contact details retained.",
        ],
    }


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python -B replay.py ORIGINALS_DIR")
    try:
        print(json.dumps(build(Path(sys.argv[1])), ensure_ascii=False, indent=2))
    except (OSError, ValueError) as e:
        raise SystemExit("Replay refused: " + str(e)) from None
