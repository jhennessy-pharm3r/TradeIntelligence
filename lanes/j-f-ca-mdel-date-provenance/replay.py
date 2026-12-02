"""Replay one bounded Canadian MDEL source-date correction, never a licence assessment."""
import argparse
from datetime import date, timedelta
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import unicodedata


RECEIPT = Path(__file__).with_name("receipt.json")
GAZETTE_PUBLISHED = "2026-06-17"
CORRECTION_PUBLISHED = "2026-10-30"
COMMENCEMENT = "2026-12-01"
SNAPSHOT = "2026-12-02"
MDEL_KIND = "establishment-record"
MDALL_KIND = "device-record"


def normalize(text):
    return " ".join(unicodedata.normalize("NFKC", text).split())


class Main(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.main = False
        self.skip = None
        self.parts = []
        self.links = []
        self.descriptions = []

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if tag == "meta" and attr.get("name") == "dcterms.description":
            self.descriptions.append(normalize(attr.get("content", "")))
        if tag == "main":
            self.main = True
        if self.main and tag in {"style", "script"}:
            self.skip = tag
        if self.main and not self.skip:
            if tag in {"br", "p", "li", "h1", "h2", "h3", "h4"}:
                self.parts.append(" ")
            if tag == "a" and "href" in attr:
                self.links.append(attr["href"])

    def handle_endtag(self, tag):
        if tag == self.skip:
            self.skip = None
        if self.main and not self.skip and tag in {"p", "li", "h1", "h2", "h3", "h4"}:
            self.parts.append(" ")
        if tag == "main":
            self.main = False

    def handle_data(self, data):
        if self.main and not self.skip:
            self.parts.append(data)

    @property
    def text(self):
        return normalize("".join(self.parts))


def primary(body):
    page = Main()
    page.feed(body.decode("utf-8", errors="replace"))
    page.close()
    if not page.text:
        raise ValueError("missing publisher main content")
    return page


def require(text, pattern, key, flags=0):
    matches = list(re.finditer(pattern, text, flags))
    if len(matches) != 1:
        raise ValueError(f"{key}: expected exactly one bounded publisher landmark")
    return matches[0]


def chronology(pages):
    final = pages["gazette-final"]
    issue = pages["gazette-issue"]
    issue_name = "June 17, 2026, Part 2, Volume 160, Number 12, Canada Gazette"
    if final.descriptions.count(issue_name) != 1 or issue.descriptions.count(issue_name) != 1:
        raise ValueError("Gazette publication metadata or issue mismatch")
    if issue.links.count("sor-dors110-eng.html") != 1:
        raise ValueError("Gazette issue does not uniquely index the exact instrument")
    require(final.text, r"Establishment Licences\): SOR/2026-110", "instrument title")
    require(final.text, r"Registration SOR/2026-110 June 4, 2026", "registration")
    # Compare the source's operative s.10, not surrounding explanatory or transitional text.
    require(final.text, r"Coming into Force 10 [^.]{1,60}\b180th\b[^.]{1,65}\bregistered\.", "section 10")
    registration = date(2026, 6, 4)
    published = date.fromisoformat(GAZETTE_PUBLISHED)
    earlier = pages["hc-earlier"].text
    require(earlier, r"MDCP Bulletin, June 17, 2026, from the Medical Devices Compliance Program", "earlier bulletin")
    require(earlier, r"December 14, 2026, 180 days after being published[^.]{1,64}June 17, 2026\.", "earlier publication anchor")
    correction = pages["hc-correction"].text
    require(correction, r"MDEL Bulletin October 30, 2026, from the Medical Devices Compliance Program", "correction bulletin")
    require(correction, r"December 1, 2026, 180 days after being registered[^.]{1,64}June 4, 2026\.", "corrected registration anchor")
    require(correction, r"correction to the coming into force date mentioned in the June 17, 2026 MDCP Bulletin", "correction target")
    corrected = (registration + timedelta(days=180)).isoformat()
    superseded = (published + timedelta(days=180)).isoformat()
    if corrected != COMMENCEMENT or superseded != "2026-12-14":
        raise ValueError("date arithmetic does not match the separately stated bulletin dates")
    law = pages["federal-law-reuse"].text
    require(law, r"accuracy of the materials reproduced and the reproduction is not represented as an official version", "law reuse")
    terms = pages["canada-site-terms"].text
    require(terms, r"for the purposes of commercial redistribution without prior written permission", "commercial reuse")
    require(terms, r"Non-commercial reproduction", "non-commercial terms")
    return {
        "instrument": "SOR/2026-110",
        "instrumentLocator": "Canada Gazette, Part II, Volume 160, Number 12; Registration and section 10",
        "registeredOn": registration.isoformat(),
        "gazettePublishedOn": GAZETTE_PUBLISHED,
        "gazetteClockAnchor": "registration",
        "gazetteCommencementOffsetDays": 180,
        "instrumentCommencementOn": corrected,
        "earlierBulletinOn": GAZETTE_PUBLISHED,
        "earlierBulletinReportedCommencementOn": superseded,
        "earlierBulletinReportedAnchor": "publication",
        "earlierBulletinDisposition": "superseded-date-only",
        "correctionBulletinOn": CORRECTION_PUBLISHED,
        "correctionBulletinReportedCommencementOn": corrected,
        "correctedBulletinReportedAnchor": "registration",
        "grain": MDEL_KIND,
        "licenceValidityFrom": None,
        "licenceValidityUntil": None,
        "regulationEndDate": None,
    }


def observation(question_kind=None, witness=None, question_day=None):
    """Explain a hypothetical source-date claim, not a person's licence or applicable law."""
    if question_kind == MDALL_KIND:
        return "wrong-grain"
    if question_kind != MDEL_KIND or not isinstance(question_day, str):
        return "insufficient"
    try:
        day = date.fromisoformat(question_day)
    except ValueError:
        return "insufficient"
    if day.isoformat() != question_day or question_day > SNAPSHOT:
        return "insufficient"
    available = {"gazette-final": GAZETTE_PUBLISHED, "hc-earlier": GAZETTE_PUBLISHED,
                 "hc-correction": CORRECTION_PUBLISHED}
    if not isinstance(witness, str) or witness not in available or question_day < available[witness]:
        return "insufficient"
    if witness == "hc-earlier":
        return "superseded-date-source" if question_day >= CORRECTION_PUBLISHED else "earlier-bulletin-only"
    if witness == "hc-correction":
        return "correction-only-not-instrument"
    return "instrument-commencement-source"  # fixed document date, not law or status at question day


def verify(input_dir, receipt):
    manifest = receipt["sources"]
    if set(manifest) != {"gazette-final", "gazette-issue", "hc-earlier", "hc-correction",
                         "federal-law-reuse", "canada-site-terms"}:
        raise ValueError("source population differs")
    pages = {}
    for key, source in manifest.items():
        body = (input_dir / (key + ".html")).read_bytes()
        if len(body) != source["bytes"] or hashlib.sha256(body).hexdigest() not in source["rawCaptureSha256"]:
            raise ValueError(f"{key}: not a retained exact original")
        pages[key] = primary(body)
    got = chronology(pages)
    if got != receipt["chronology"]:
        raise ValueError("extracted source chronology differs from receipt")
    return got


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("originals", type=Path, help="local retained capture directory; this command never fetches")
    args = cli.parse_args()
    try:
        got = verify(args.originals, json.loads(RECEIPT.read_text(encoding="utf-8")))
    except (ValueError, OSError) as err:
        cli.exit(1, f"Replay failed: {err}\n")
    print(json.dumps(got, indent=2))


if __name__ == "__main__":
    main()
