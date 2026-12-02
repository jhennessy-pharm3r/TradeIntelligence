"""Verify issuer-reported acquisition dates and legal names without copying source content."""
import argparse
import hashlib
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import subprocess

ACQUIRER = "Diagnostica Stago, Inc."
TARGET = "Thrombinoscope BV"
TIMELINE = "https://www.stago.com/stago-group/key-figures/"
SOURCES = {
    "issuer-us.html": {
        "url": "https://www.stago-us.com/products-services/product-service-news/detail/article/stago-establishes-stake-in-thrombin-generation-through-acquisition-of-thrombinoscope-bv/",
        "bytes": 55514, "sha256": "5169b2df852f418f53b29b80027323bb5602dae1ffd3197a4caf7317b6b80701",
        "locator": "Issuer article, opening summary and displayed dateline",
        "sourceRole": "first-party issuer-hosted version",
    },
    "issuer-pr-carriage.html": {
        "url": "https://pr.shawtodd.com/Diagnostica_Stago/2010/0910_Stago_Thrombinoscope-acquisition/",
        "bytes": 4975, "sha256": "643216986987a42e54c753b24bcb4a8953cb9030be721940db9f82830576f5dd",
        "locator": "Issuer-attributed press copy on third-party PR host, opening paragraph and displayed dateline",
        "sourceRole": "separately datelined issuer-attributed version; not independent corroboration",
    },
    "issuer-timeline.html": {
        "url": TIMELINE, "bytes": 66038,
        "sha256": "ecc02dc902e89d5353a180926748389a08811d854c2d35e92af12ab6c5440e31",
        "locator": "Group timeline 2009 bullet, acquisition clause naming Synapse and Thrombinoscope",
        "sourceRole": "year-only group narrative, not a dated acquisition instrument",
    },
}
LEGACY = {"commit": "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf", "path": "data/stago/corporate_history.json",
          "sha256": "74ad9776af8120a862a6cd1d3a2dbd0e4ead8e17bc26da7cdfddde8d40097993", "ordinal": 8}
US_DAY = "July 1, 2011"
CARRY_DAY = "September 23, 2010"
EXACT_LINK = "recently finalized the acquisition of " + TARGET


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


class RelevantBlocks(HTMLParser):
    """Select only reviewed coarse locator tags; other page text is not projected."""
    def __init__(self, mode):
        super().__init__()
        self.mode = mode
        self.tag = {"issuer-us.html":"div", "issuer-pr-carriage.html":"p", "issuer-timeline.html":"li"}[mode]
        self.depth = 0
        self.current = []
        self.blocks = []

    def handle_starttag(self, tag, attrs):
        if tag == self.tag and (self.depth or self.mode != "issuer-us.html" or dict(attrs).get("class") == "summary"):
            self.depth += 1

    def handle_data(self, data):
        if self.depth:
            self.current.append(data)

    def handle_endtag(self, tag):
        if tag == self.tag and self.depth:
            self.depth -= 1
            if not self.depth:
                self.blocks.append(" ".join(" ".join(self.current).split()))
                self.current.clear()


def read_blocks(root, source):
    s = SOURCES[source]
    raw = (root / source).read_bytes()
    require(len(raw) == s["bytes"] and hashlib.sha256(raw).hexdigest() == s["sha256"],
            "unreviewed original bytes: " + source)
    parser = RelevantBlocks(source)
    parser.feed(raw.decode("utf-8"))
    return parser.blocks


def statement(blocks, day, competing_day):
    expected = ACQUIRER + " (DSI), " + EXACT_LINK
    candidates = [s for s in blocks if s.startswith(day + ",")]
    require(len(candidates) == 1 and expected in candidates[0][:240] and competing_day not in candidates[0],
            "attributed dateline and exact named completed-acquisition wording not jointly verified")
    require(sum(expected in s for s in blocks) == 1, "duplicate or misplaced acquisition statement")


def timeline(blocks):
    matches = [s for s in blocks if s.startswith("2009") and "Synapse" in s and "Thrombinoscope" in s]
    require(len(matches) == 1 and "Synapse* and Thrombinoscope* acquisition" in matches[0],
            "combined year-only timeline clause not uniquely verified")


def legacy_scope(raw):
    require(hashlib.sha256(raw).hexdigest() == LEGACY["sha256"], "unreviewed frozen discovery snapshot")
    events = json.loads(raw)["events"]
    require(len(events) == 14 and events[7] == {"year":2009, "entity":"Synapse / Thrombinoscope",
                                               "event":"acquired", "source":TIMELINE},
            "pinned lead is not the combined 2009 narrative")


def build(upstream, root):
    legacy_scope(upstream)
    statement(read_blocks(root,"issuer-us.html"),US_DAY,CARRY_DAY)
    statement(read_blocks(root,"issuer-pr-carriage.html"),CARRY_DAY,US_DAY)
    timeline(read_blocks(root,"issuer-timeline.html"))
    return {
        "schema": "stago-thrombinoscope-issuer-acquisition-wording-v1",
        "capturedOnUtc": "2026-12-02",
        "discoveryOnly": LEGACY,
        "coverage": {"originalDocumentsPerCaptureSet": 3, "matchingCaptureSets": 2, "issuerAcquisitionTopics": 1,
                     "exactLegalClosingDatesVerified": 0, "canonicalRecordsAdded": 0},
        "namedAcquisitionStatement": {
            "reportedAcquirerAsPrinted": ACQUIRER, "targetCompanyAsPrinted": TARGET,
            "issuerDescription": "reports it had finalized the acquisition of the named target",
            "transactionInstrumentVerified": False, "exactLegalClosingDate": None,
            "firstPartyHostDateline": "2011-07-01", "thirdPartyCarriedCopyDateline": "2010-09-23",
            "datelineMeaning": "the two displayed statements or copies; neither is assigned as the closing or effective date",
        },
        "yearOnlyContext": {"reportedYear": 2009, "timelineNames": ["Synapse","Thrombinoscope"],
                            "scope": "separate group milestone, not used to resolve the exact named transaction date"},
        "sources": [{"fileName": name, **pin} for name,pin in SOURCES.items()],
        "limits": [
            "One named acquisition topic. Separately dated publications and the group milestone are not multiple transactions or independent reporting.",
            "No legal transaction instrument, exact closing date, deal structure, share percentage, Synapse legal party, immediate parent or present ownership verified.",
            "No company/site geography, legal-status, partner, supply, trade, product, technical or personal fields projected.",
            "Selected bibliographic and corporate facts only; no raw files, photographs, press text or attachments redistributed.",
        ],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--upstream-checkout", type=Path, required=True)
    parser.add_argument("--originals", type=Path, required=True)
    a = parser.parse_args()
    try:
        pinned = subprocess.check_output(["git", "-C", str(a.upstream_checkout), "show",
                                          LEGACY["commit"]+":"+LEGACY["path"]],
                                         env={**os.environ, "GIT_NO_LAZY_FETCH":"1"})
        print(json.dumps(build(pinned, a.originals),ensure_ascii=False,indent=2))
    except (OSError, TypeError, ValueError, KeyError, IndexError, subprocess.CalledProcessError) as e:
        parser.exit(1,f"Replay refused: {e}\n")


if __name__ == "__main__":
    main()
