"""Replay scoped public, attributed business facts. Never emit original content."""
from hashlib import sha256
from html import unescape
import json
from pathlib import Path
import re
import sys

RNS = ("rns8393i.html", "https://www.lse.co.uk/rns/distribution-agreement-with-diagnostica-stago-mntlkttzp2tcmvi.html?mobile_view=desktop", 115046, "df1f0be80c888134a53e28733f63d847aef4685aaee689bd93e3119180d9ec66")
SEC = "https://www.sec.gov/Archives/edgar/data/1321834/"
Q1 = ("000149315218009983.html", SEC + "000149315218009983/form10-q.htm", 1264153, "714aed23a28e68069abe3bc7407658a7d3968ab4dd4684778b2b50d0677bbdc3")
Q2 = ("000149315218011834.html", SEC + "000149315218011834/form10-q.htm", 1082719, "e72900afc33b5b9db5dfbe55eaf10fa40e52aa6c7d82dfbaae845339cce539d7")
AKERS = "Akers Biosciences, Inc."


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def read_verified(root, source):
    name, _, size, digest = source
    raw = (root / name).read_bytes()
    require(len(raw) == size and sha256(raw).hexdigest() == digest,
            "Unreviewed original bytes: " + name)
    return " ".join(unescape(re.sub(r"<[^>]*>", " ", raw.decode("utf-8"))).split())


def inspect(rns, q1, q2):
    rns_locator = rns.find("RNS Number : 8393I")
    require(rns_locator >= 0, "Missing exact announcement")
    announcement = rns[rns_locator:rns_locator + 850]
    require(all(phrase in announcement for phrase in
                [AKERS, "26 March 2018", "three-year National Distribution Agreement",
                 "with Diagnostica Stago, Inc.", "across the US"]),
            "Unexpected announcement entity, date, term or geography")
    exact_q1 = re.findall(r"Diagnostica Stago, SA \(“Stago”\)", q1)
    require(len(exact_q1) == 1, "Missing or repeated Q1 alternate legal string")
    require("Akers’ U.S. distribution partners" in q1 and
            "Thermo Fisher Scientific and Diagnostica Stago" in q1,
            "Missing scoped Q1 role observation")
    require(re.search(r"of our distributors, Cardinal Health, Thermo Fisher Scientific and Diagnostica Stago,? accounted for", q2),
            "Missing Q2 pooled distributor attribution")
    require(AKERS in q2 and "New Jersey corporation" in q2 and
            "two wholly owned subsidiaries, Akers Acquisition Sub, Inc. and Bout Time Marketing Corporation" in q2,
            "Missing Q2 identity and consolidation scope")
    return {
        "announcingIssuer": AKERS,
        "announcementDate": "2018-03-26",
        "namedDistributionEntity": "Diagnostica Stago, Inc.",
        "reportedRole": "U.S. distributor of an Akers diagnostic test",
        "announcedTermYears": 3,
        "q1AlternateDistributionNameAsPrinted": "Diagnostica Stago, SA",
        "q2PooledSalesIncludeMultipleDistributors": True,
        "q2FilerJurisdiction": "New Jersey",
        "q2FilerConsolidatesTwoNamedWhollyOwnedSubsidiaries": True,
        "counterpartyIdentityAcrossSources": "unresolved",
        "independenceCoveringObservationDate": "unverified",
        "partnerAdmission": False,
    }


def build(root):
    statements = inspect(*(read_verified(root, s) for s in [RNS, Q1, Q2]))
    return {
        "schema": "akers-stago-distribution-receipt-v1",
        "scope": "historical source-attributed distribution announcement and related filing context",
        "statements": statements,
        "sources": [
            {"url": s[1], "fileName": s[0], "bytes": s[2], "sha256": s[3], **metadata}
            for s, metadata in zip([RNS, Q1, Q2], [
                {"issuer": AKERS, "document": "RNS 8393I", "publishedDate": "2018-03-26",
                 "locator": "RNS number and opening paragraph"},
                {"issuer": AKERS, "document": "10-Q, 0001493152-18-009983", "publishedDate": "2018-07-13",
                 "periodEnded": "2018-03-31", "locator": "Part I Item 2, Distribution and Summary of Statements of Operations"},
                {"issuer": AKERS, "document": "10-Q, 0001493152-18-011834", "publishedDate": "2018-08-14",
                 "periodEnded": "2018-06-30", "locator": "Part I Item 1 Note 1 and Item 2 pooled distributor sales"},
            ], strict=True)
        ],
        "limits": [
            "Issuer reports; no signed agreement, exact start/end or continuing relationship independently established.",
            "Do not join the two different legal-name strings or allocate the pooled results to a single distributor.",
            "Akers reporting its own subsidiaries does not establish either party’s independence from the other at the observation date.",
            "No exact importer, shipment, facility, product crosswalk, channel volume, or regulatory finding.",
        ],
    }


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python -B replay.py ORIGINALS_DIR")
    try:
        print(json.dumps(build(Path(sys.argv[1])), ensure_ascii=False, indent=2))
    except (OSError, ValueError) as exc:
        raise SystemExit(f"Replay refused: {exc}") from None
