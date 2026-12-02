"""Verify reviewed public HTML capture landmarks without retaining publisher text in the repository."""
import argparse
import hashlib
import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen

BASE = Path(__file__).resolve().parent
DATA = json.loads((BASE / "reference.json").read_text())
ANCHORS = {
    "ecfr-807-39": ("misbranding by reference to establishment registration", "does not in any way denote approval of the establishment"),
    "ecfr-807-97": ("misbranding by reference to premarket notification", "does not in any way denote official approval"),
    "ecfr-141-86": ("contents of invoices and general requirements", "detailed description of the merchandise", "quantities in the weights and measures", "country of origin of the merchandise"),
    "fda-decisions": ("premarket notification [510(k)]", "substantially equivalent", "premarket approval (pma)"),
    "fda-accessgudid": ("accessgudid (for the public)", "key device identification information submitted"),
    "dea-mission": ("drug enforcement administration", "mission"),
    "aphis-about": ("about the animal and plant health inspection service",),
    "usfws-cites-about": ("cites", "international affairs"),
    "cdc-global-health": ("about the global health center",),
    "epa-mission": ("our mission and what we do",),
    "phmsa-mission": ("phmsa's mission",),
    "ofac-about": ("about ofac", "office of foreign assets control"),
}

class VisibleText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in {"script", "style"}:
            self.skip += 1

    def handle_endtag(self, tag):
        if tag in {"script", "style"}:
            self.skip = max(0, self.skip - 1)

    def handle_data(self, text):
        if not self.skip:
            self.parts.append(text)

def inspect(source, body):
    visual = VisibleText()
    visual.feed(body.decode("utf-8", errors="strict"))
    plain = " ".join(" ".join(visual.parts).lower().split()).replace("’", "'")
    anchors = list(ANCHORS[source["id"]])
    if source["snapshotDate"]:
        y, m, d = source["snapshotDate"].split("-")
        anchors.append(f"displaying the ecfr in effect on {int(m)}/{int(d)}/{y}")
    for anchor in anchors:
        if anchor not in plain:
            raise ValueError(f'{source["id"]}: missing reviewed landmark: {anchor}')
    digest = hashlib.sha256(body).hexdigest()
    return {"id": source["id"], "landmarks": len(anchors), "bytes": len(body), "sha256": digest,
            "same_capture": digest == source["captureSha256"] and len(body) == source["captureBytes"]}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, help="Replay HTML previously saved as <id>.html; no network in this mode")
    args = parser.parse_args()
    if set(ANCHORS) != {s["id"] for s in DATA["sources"]}:
        raise ValueError("Source and verification inventory do not reconcile")
    receipts = []
    for source in DATA["sources"]:
        if args.cache is not None:
            body = (args.cache / (source["id"] + ".html")).read_bytes()
        else:
            request = Request(source["url"], headers={"User-Agent": "TradeIntelligence Public Source Replay/1.0"})
            with urlopen(request, timeout=30) as response:
                if response.status != 200 or response.geturl() != source["url"]:
                    raise ValueError(f'{source["id"]}: unexpected status or final URL')
                body = response.read(1_000_001)
        if len(body)>1_000_000:
            raise ValueError(f'{source["id"]}: response exceeds size limit')
        receipts.append(inspect(source, body))
    print(json.dumps({"landmark_verified_sources":len(receipts),
                      "exact_original_capture_matches":sum(r["same_capture"] for r in receipts),
                      "receipts":receipts},indent=2))

if __name__ == "__main__":
    main()
