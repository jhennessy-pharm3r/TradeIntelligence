"""Replay the 34 public direct 510(k) keys, not the already replayed 96 gap keys."""
import argparse,importlib.util,json,pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("gap",ROOT/"scripts/replay-stago-public-application-gaps.py")
gap=importlib.util.module_from_spec(spec);spec.loader.exec_module(gap)
SEED=ROOT/"docs/audits/stago-direct-application-reagent-crosswalk-2026-12-04.json"
def input_cohort():
    data=json.loads(SEED.read_text())
    audit=json.loads(gap.AUDIT.read_text())
    gap.require(data["upstream"]==audit["upstream"],"upstream pin mismatch")
    direct={r["application"]:r for r in data["direct"]}
    edges={r["application"]:r for r in audit["publicApplicationEdges"] if r["decisions"]}
    gap.require(len(data["direct"])==len(direct)==len(edges)==35 and set(direct)==set(edges),"direct source denominator mismatch")
    for k,r in direct.items():
        gap.require(edges[k]["decisions"]==[r["ordinal"]],"source ordinal mismatch")
        gap.require(gap.CODE.fullmatch(r["productCode"]) and r["sourceUrl"].startswith("https://www.accessdata.fda.gov/"),"invalid source identifier")
    cohort={k:r for k,r in edges.items() if gap.KEY.fullmatch(k)}
    gap.require(len(cohort)==34 and set(edges)-set(cohort)=={"DEN180017"},"unexpected decision pathway")
    gap.require(not set(cohort)&set(gap.gap_cohort(audit)),"duplicate gap acquisition")
    return data,direct,cohort
def capture(raw):
    data,direct,cohort=input_cohort()
    # The existing archive helper compares the six fields of the three observed
    # FDA pages. Preserve additional codes separately as page observations.
    html=[r["official"] for r in data["reagentCrosswalk"]]
    directory=json.loads(gap.DIRECTORY.read_text())["rows"]
    receipt=gap.replay(raw,cohort,html,directory)
    receipt["scope"]="34 pinned public direct-applicant 510(k) keys in the 1996-current FDA original archive; all held for exact independent review. DEN180017 is a separate De Novo pathway; no private identifiers or runtime admission."
    receipt["upstream"]=data["upstream"]
    for row in receipt["rows"]:
        key=row["application"];source=direct[key];row["upstreamDirectOrdinal"]=source["ordinal"]
        record=row.get("decision")
        if record:
            fields=("applicant","deviceName","decisionDate","productCode")
            row["upstreamDifferences"]=[f for f in fields if record[f].strip().casefold()!=source[f].strip().casefold()]
            row["upstreamComparison"]="fields-match" if not row["upstreamDifferences"] else "field-discrepancy-review"
    receipt["coverage"]["upstreamFieldsAgree"]=sum(r.get("upstreamComparison")=="fields-match" for r in receipt["rows"])
    receipt["coverage"]["upstreamFieldDiscrepancies"]=sum(r.get("upstreamComparison")=="field-discrepancy-review" for r in receipt["rows"])
    receipt["coverage"]["deNovoSeparate"]=1
    return receipt
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--archive",type=pathlib.Path);p.add_argument("--output",type=pathlib.Path,required=True);a=p.parse_args()
    raw=a.archive.read_bytes() if a.archive else gap.fetch_archive()
    receipt=capture(raw)
    if not a.archive and not receipt["archive"]["priorPinMatched"]:
        second=gap.fetch_archive()
        gap.require(gap.sha(second)==receipt["archive"]["sha256"],"archive vintage changed on replay")
        receipt["archive"]["repeatCaptureSha256"]=gap.sha(second)
    receipt["archive"]["capturedUtc"]=gap.dt.datetime.now(gap.dt.timezone.utc).isoformat()
    a.output.parent.mkdir(parents=True,exist_ok=True)
    tmp=a.output.with_suffix(".tmp");tmp.write_text(json.dumps(receipt,indent=2)+"\n");tmp.replace(a.output)
    print(json.dumps(receipt["coverage"],indent=2))
if __name__=="__main__":main()
