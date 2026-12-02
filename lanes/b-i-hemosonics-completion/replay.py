"""Replay one historical company statement without reproducing corporate source text."""
import argparse
from datetime import datetime
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess

HERE = Path(__file__).resolve().parent
URLS = {
    "hemosonics.html": "https://hemosonics.com/news/stago-group-acquires-hemosonics-llc/",
    "advisor.pdf": "https://www.ferghanapartners.com/wp-content/uploads/2017/05/StagoGroupAcquiresHemoSonicsLLC.pdf",
    "stago.pdf": "https://www.stago.com/sites/default/files/2023-07/Stago-ATO-Press-Release.pdf",
}
HEADING = "Stago Group acquires HemoSonics LLC"
DATE_TEXT = "May 30, 2017"
GROUP = "Stago Group"
SUBJECT = "HemoSonics LLC"
COMPLETION = r"The Stago [Gg]roup announced today that it has completed the acquisition of HemoSonics LLC(?=[,.;\s]|$)"


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def compact(s):
    return " ".join(s.replace("\u200b", "").split())


def verify(blob, variants, name):
    digest = sha256(blob).hexdigest()
    require(any(len(blob) == pin["bytes"] and digest == pin["sha256"] for pin in variants),
            "Changed original bytes: " + name)


class CompanyPage(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.in_main = False
        self.target_mains = 0
        self.main_tags = 0
        self.capture = None
        self.field_text = []
        self.result = {"h1": [], "small": [], "lead": []}
        self.lead_depth = 0
        self.lead_widgets = 0
        self.canonical = []
        self.ignored = None
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if tag == "link" and fields.get("rel") == "canonical":
            self.canonical.append(fields.get("href"))
        if tag == "main":
            self.main_tags += 1
            css = (fields.get("class") or "").split()
            self.in_main = fields.get("id") == "content" and "post-436" in css and "company_news" in css
            self.target_mains += self.in_main
        if not self.in_main:
            return
        if tag in ("script", "style"):
            self.ignored = tag
        if tag == "div":
            if self.lead_depth:
                self.lead_depth += 1
            elif "elementor-element-c0542e5" in (fields.get("class") or "").split():
                self.lead_widgets += 1
                self.lead_depth = 1
        if not self.capture and not self.ignored and (tag == "h1" or
                (tag == "small" and "news-date" in (fields.get("class") or "").split())):
            self.capture = tag
            self.field_text = []

    def handle_data(self, text):
        if not self.ignored:
            if self.capture:
                self.field_text.append(text)
            if self.lead_depth:
                self.result["lead"].append(text)

    def handle_endtag(self, tag):
        if tag == self.ignored:
            self.ignored = None
        if tag == self.capture:
            value = compact("".join(self.field_text))
            if value:
                self.result[tag].append(value)
            self.capture = None
        if tag == "div" and self.lead_depth:
            self.lead_depth -= 1
        if tag == "main":
            self.in_main = False


def parse_company(html):
    page = CompanyPage(html)
    require(page.main_tags == page.target_mains == 1 and page.canonical == [URLS["hemosonics.html"]],
            "Wrong company publication or duplicate page scope")
    require(page.result["h1"] == [HEADING] and page.result["small"] == [DATE_TEXT],
            "Missing or changed company heading or visible announcement date")
    lead = compact("".join(page.result["lead"]))
    require(page.lead_widgets==1 and re.match(r"^[^–—]{1,100}[–—]\s*"+DATE_TEXT+r"\s*[–—]\s*"+COMPLETION, lead),
            "Exact completed-acquisition statement not found in the first company paragraph")
    return {"sourceId":"hemosonics-company-announcement",
            "locator":"Company news article 436: heading, displayed date and first paragraph",
            "groupAsNamed":GROUP,"targetAsNamed":SUBJECT,
            "announcementDate":datetime.strptime(page.result["small"][0], "%B %d, %Y").date().isoformat(),
            "action":"announcement reporting that the acquisition had completed",
            "exactLegalClosingDate":None,"exactLegalBuyerVehicle":None}


def parse_advisor(text, company):
    content = compact(text)
    require(re.match(r"^Stago Group Acquires HemoSonics LLC News release \| 30th May 2017 ",
                     content), "Wrong advisor publication or date")
    require(len(re.findall(r"May 30, 2017 / B3C newswire / --\s*"+COMPLETION, content)) == 1 and
            company["announcementDate"] == "2017-05-30" and company["targetAsNamed"] == SUBJECT,
            "Advisor text does not corroborate the same dated statement")
    return {"sourceId":"hemosonics-advisor-copy","physicalPage":1,
            "locator":"News release heading, dated opening and completion clause",
            "announcementDate":company["announcementDate"],
            "relationship":"participant-hosted rendition of the same announcement; not a second event"}


def parse_stago(text):
    content = compact(text)
    acquisition = re.findall(r"acquiring and integrating specialized companies:(.*?)"
                             r"strengthening its manufacturing capacity", content, re.S)
    require(len(acquisition)==1 and len(re.findall(r"\b2017\s*[\uf0e0→]\s*HemoSonics\b", acquisition[0]))==1,
            "Missing year-only HemoSonics milestone in Stago acquisition context")
    return {"sourceId":"stago-ato","existingClaimId":"org-hemosonics","physicalPage":2,
            "locator":"Company development, acquisition bullet","reportedYear":"2017",
            "datePrecision":"year only; not an announcement or effective day"}


def page(path, page_number):
    return subprocess.check_output(["pdftotext","-layout","-f",str(page_number),"-l",str(page_number),str(path),"-"],
                                   text=True,encoding="utf-8")


def replay(directory, receipt):
    require({k:v["url"] for k,v in receipt["sources"].items()}==URLS, "Unexpected sources")
    for name, spec in receipt["sources"].items():
        verify((directory/name).read_bytes(),spec["captures"],name)
    company = parse_company((directory/"hemosonics.html").read_text(encoding="utf-8"))
    return {"companyAnnouncement":company,
            "advisorCorroboration":parse_advisor(page(directory/"advisor.pdf",1),company),
            "priorYearOnlyMilestone":parse_stago(page(directory/"stago.pdf",2)),
            "addedCanonicalFindings":0}


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--originals",required=True,type=Path,help="Folder containing exact privately saved public originals")
    args=ap.parse_args()
    receipt=json.loads((HERE/"receipt.json").read_bytes())
    require(replay(args.originals,receipt)==receipt["projection"],"Changed projected historical facts")
    print("Verified three original sources; one reported completion announcement, with exact legal closing unknown.")


if __name__=="__main__":
    main()
