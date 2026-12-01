"""Replay bibliographic index coverage only; no product SDS sections are parsed."""
from argparse import ArgumentParser
from collections import Counter
from datetime import date
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
import json
import re
import subprocess

RECEIPT=Path(__file__).with_name("receipt.json")


def check(result,message):
    if not result:
        raise ValueError(message)


class OfficialLookup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.forms=[]
        self.current=None
    def handle_starttag(self,tag,attrs):
        values=dict(attrs)
        if tag=="form":
            self.current=(values,set())
            self.forms.append(self.current)
        if self.current and tag in ("input","select"):
            self.current[1].add(values.get("name"))
    def handle_endtag(self,tag):
        if tag=="form":
            self.current=None


def verify_portal(html, action):
    p=OfficialLookup()
    p.feed(html)
    fields={"pickARegion","tx_sanotices_pi1[search]","tx_sanotices_pi1[valider]"}
    check(any(f.get("method","").lower()=="post" and f.get("action")==action
              and fields<=names for f,names in p.forms),"documented lookup form changed")


def header_status(value):
    results=re.findall(r"(?m)^HTTP/\S+\s+(\d{3})\b",value)
    check(results,"no final HTTP response status")
    return int(results[-1])


def replay(dirname, upstream, plan):
    pin=plan["upstream"]
    raw=subprocess.check_output(["git","-C",upstream,"show",pin["commit"]+":"+pin["path"]])
    check(sha256(raw).hexdigest()==pin["sha256"],"legacy inventory changed")
    rows=json.loads(raw)["records"]
    check((len(rows),len({r["catalogue_reference"] for r in rows}),sum(bool(r["specific_SDS_url"]) for r in rows))
          ==(pin["pointerRows"],pin["uniqueRefStrings"],pin["directIndividualUrls"]),"legacy pointer counts changed")
    by_source=Counter(r["document_source_id"] for r in rows)
    for d in plan["indexes"]:
        p=dirname/d["file"]
        b=p.read_bytes()
        check(b.startswith(b"%PDF-") and len(b)==d["bytes"] and sha256(b).hexdigest()==d["sha256"],"original index changed")
        info=subprocess.check_output(["pdfinfo",str(p)],text=True)
        check(re.search(r"(?m)^Pages:\s+"+str(d["pages"])+r"\s*$",info),"wrong original page count")
        cover=subprocess.check_output(["pdftotext","-f","1","-l","1","-layout",str(p),"-"],text=True).splitlines()
        heading=" ".join(" ".join(cover[:4]).split())
        check(date.fromisoformat(d["date"]).strftime("%d/%m/%Y") in heading and "subject to Safety Data Sheet" in heading,"wrong index heading/date")
        check(by_source[d["id"]]==d["legacyPointerRows"],"wrong legacy allocation")
    lookup=plan["lookup"]
    raw_portal=(dirname/"portal.html").read_bytes()
    check(sha256(raw_portal).hexdigest()==lookup["portalSha256"] and lookup["portalStatus"]==200,"portal snapshot changed")
    verify_portal(raw_portal.decode("utf8"),lookup["actionUrl"])
    for p in lookup["probes"]:
        headers=dirname/(p["countrySelection"]+"-"+p["ref"]+".headers")
        check(header_status(headers.read_text())==503==p["http"] and not p["individualOriginalVerified"],"lookup observation changed; review new access result")
    check(lookup["individualOriginalsVerified"]==0,"unexpected individual verification")
    return {"originalIndexes":len(plan["indexes"]),"legacyPointerRows":len(rows),"publicForm503":len(lookup["probes"]),"individualOriginalsVerified":0}


def public_projection(plan):
    allowed=("id","title","date","language","fileScope","jurisdiction","pages","sha256","url")
    return {"indexes":[{k:d[k] for k in allowed} for d in plan["indexes"]],
            "pointerRows":plan["upstream"]["pointerRows"],"uniqueRefStrings":plan["upstream"]["uniqueRefStrings"],
            "directIndividualUrls":plan["upstream"]["directIndividualUrls"],"observedOn":plan["observedOn"],
            "lookupAttempts":len(plan["lookup"]["probes"]),
            "http503Observed":sum(p["http"]==503 for p in plan["lookup"]["probes"]),
            "individualOriginalsVerified":plan["lookup"]["individualOriginalsVerified"]}


def main():
    p=ArgumentParser(description=__doc__)
    p.add_argument("--originals",type=Path,required=True)
    p.add_argument("--upstream",required=True)
    a=p.parse_args()
    plan=json.loads(RECEIPT.read_text())
    count=replay(a.originals,a.upstream,plan)
    public=RECEIPT.parents[2]/"src/sds-coverage-public.json"
    check(json.loads(public.read_text())==public_projection(plan),"public bibliography/aggregates changed")
    print(json.dumps(count,indent=2))


if __name__=="__main__":
    main()
