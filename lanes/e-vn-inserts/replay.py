"""Replay the access distinction for this indexed-only packet; never publish failed response bytes."""
from argparse import ArgumentParser
from pathlib import Path
import json
import re

plan=Path(__file__).with_name("access-receipt.json")

def ok(value,message):
    if not value:
        raise ValueError(message)

def verify_failure(headers,body,wanted_status,wanted_bytes):
    statuses=re.findall(r"(?m)^HTTP/\S+\s+(\d{3})\b",headers)
    ok(statuses and int(statuses[-1])==wanted_status,"unexpected final HTTP response")
    ok(len(body)==wanted_bytes and not body.startswith(b"%PDF-"),"recorded result was not a verified PDF download")

def main():
    a=ArgumentParser(description=__doc__)
    a.add_argument("directory",type=Path)
    path=a.parse_args().directory
    receipt=json.loads(plan.read_bytes())
    d=receipt["directGet"]
    ok(d["attempted"]==len(d["observedHttp"])==len(d["bytes"])==2 and d["sha256"] is None
       and not d["originalPdfVerified"],"unverified original cannot have a fingerprint")
    for i,(http,n) in enumerate(zip(d["observedHttp"],d["bytes"]),1):
        verify_failure((path/f"origin-{i}.headers").read_text(),(path/f"origin-{i}.bin").read_bytes(),http,n)
    print("2 direct requests replayed as observed non-PDF HTTP failures; indexed facts require separate page check.")

if __name__=="__main__":
    main()
