#!/usr/bin/env python3
"""Replay scoped Canadian public-register coverage without retaining source addresses."""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import sys
import unicodedata

HERE = Path(__file__).resolve().parent
OGL = "https://open.canada.ca/en/open-government-licence-canada"
FEDERAL = "https://open.canada.ca/data/dataset/0032ce54-c5dd-4b66-99a0-320a7b5e99f2"
MDALL = "https://open.canada.ca/data/en/dataset/c801a084-210b-4cd2-8513-26a00b66eb6f"
EN_COLUMNS = ("Corporation number","Corporate name - form 1","Corporate name - form 2")
FR_COLUMNS = ("Numéro de société","Dénomination sociale - version 1","Dénomination sociale - version 2")
CONTROL = "AIR CANADA"
MAX_CSV = 200_000_000


def need(ok,message):
    if not ok:
        raise ValueError(message)


def normalized(text):
    decomposed = unicodedata.normalize("NFKD", text.upper())
    return " ".join(re.sub(r"[^A-Z0-9]+"," ","".join(c for c in decomposed if not unicodedata.combining(c))).split())


class HashedReader(io.RawIOBase):
    def __init__(self, source):
        self.source = source
        self.digest = hashlib.sha256()
        self.size = 0

    def readable(self):
        return True

    def readinto(self, target):
        n = self.source.readinto(target)
        if n:
            self.size += n
            need(self.size <= MAX_CSV,"CSV exceeds agreed byte bound")
            self.digest.update(memoryview(target)[:n])
        return n


def scan_federal(source,language):
    tracked = HashedReader(source)
    with io.TextIOWrapper(io.BufferedReader(tracked),encoding="utf-8-sig",newline="") as text:
        reader = csv.reader(text,strict=True)
        header = next(reader)
        fields = EN_COLUMNS if language=="en" else FR_COLUMNS
        need(len(header)==18 and all(header.count(k)==1 for k in fields),"unrecognized official company schema")
        number, first, second = [header.index(k) for k in fields]
        counts = {"recordsScanned":0,"malformedRows":0,"stagoWordMatches":0,
                  "stagoSubstringOnlyMatches":0,"airCanadaControlMatches":0}
        for row in reader:
            counts["recordsScanned"] += 1
            if len(row)!=len(header) or not row[number].strip():
                counts["malformedRows"] += 1
                continue
            names = {normalized(row[first]),normalized(row[second])}
            word = any("STAGO" in item.split() for item in names)
            counts["stagoWordMatches"] += word
            counts["stagoSubstringOnlyMatches"] += not word and any("STAGO" in item for item in names)
            counts["airCanadaControlMatches"] += CONTROL in names
    return {"bytes":tracked.size,"sha256":tracked.digest.hexdigest(),"counts":counts}


def mdall_observation(raw,selector):
    need(len(raw) <= 10000,"unexpected MDALL original size")
    response = json.loads(raw)
    need(isinstance(response,dict),"unexpected company response shape")
    need(selector==103099 and response.get("company_id")==selector and response.get("company_name")=="DIAGNOSTICA STAGO SAS"
         and response.get("country_cd")=="FR" and response.get("company_status")=="A","wrong independent France control")
    return {"bytes":len(raw),"sha256":hashlib.sha256(raw).hexdigest(),"result":"distinct-France-control",
            "companyRecordReturned":True,"companyId":selector,"companyName":"DIAGNOSTICA STAGO SAS","countryCode":"FR","statusField":"A"}


def receipt():
    return json.loads((HERE/"receipt.json").read_bytes())


def verify_federal(file_name,source):
    rows = [r for r in receipt()["federal"]["resources"] if r["fileName"]==file_name]
    need(len(rows)==1,"unexpected federal corpus file")
    pin = rows[0]
    facts = scan_federal(source,pin["language"])
    need(all(facts[k]==pin[k] for k in facts),"federal capture bytes or counts changed; rereview required")
    return facts


def verify_mdall(directory):
    pins = receipt()["mdall"]["requests"]
    need({p.name for p in directory.glob("*.json")}=={r["fileName"] for r in pins},"wrong exact MDALL file set")
    for pin in pins:
        observed = mdall_observation((directory/pin["fileName"]).read_bytes(),pin["requestId"])
        need(all(observed[k]==pin[k] for k in observed),"MDALL capture bytes or outcome changed; rereview required")


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="kind",required=True)
    fed = sub.add_parser("federal")
    fed.add_argument("file_name")
    fed.add_argument("path",help="- for an original published byte stream; never use an unreviewed refreshed snapshot")
    mdall = sub.add_parser("mdall")
    mdall.add_argument("directory",type=Path)
    args = parser.parse_args()
    if args.kind=="federal":
        if args.path=="-":
            result=verify_federal(args.file_name,sys.stdin.buffer)
        else:
            with Path(args.path).open("rb") as stream:
                result=verify_federal(args.file_name,stream)
        print(json.dumps(result))
    else:
        verify_mdall(args.directory)
        print("Verified the exact original MDALL France control")
