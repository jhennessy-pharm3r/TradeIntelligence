"""Replay the FDA legacy report's public, read-only country searches for missing refusal periods."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from threading import Lock
from time import monotonic, sleep
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from build import IDENTITIES, scan_archive

LEGACY = "https://www.accessdata.fda.gov/scripts/ImportRefusals/index.cfm"
INTRO = LEGACY + "?action=facades.intro"
CONTROLS = "https://www.accessdata.fda.gov/scripts/ImportRefusals/JS/pageJS/intro.js"
DASHBOARD = "https://datadashboard.fda.gov/oii/cd/imprefusals.htm"
LEGACY_BASE = LEGACY.rsplit("/",1)[0]
ARCHIVES = {p:f"{LEGACY_BASE}/downloads/Import_Refusal_{p}.zip" for p in ("2014-2018","2019-2023")}
FIRMS = {"FR":("France","3003565434"),"IE":("Ireland","3009022753")}
RELEASE = Path(__file__).with_name("release.json")
CAP = 15_000_000
PACER_LOCK = Lock()
NEXT = 0.0

def digest(raw):
    return sha256(raw).hexdigest()

def request(url, fields=None):
    # Use the request and parameters in FDA's public report scripts. No cookies or credentials.
    global NEXT
    with PACER_LOCK:
        sleep(max(0,NEXT-monotonic()))
        NEXT=monotonic()+0.34
    data = None if fields is None else urlencode(fields).encode("ascii")
    method = "GET" if data is None else "POST"
    try:
        with urlopen(Request(url,data=data,method=method),timeout=18) as reply:
            b=reply.read(CAP+1)
            if len(b)>CAP:
                return (dict(status="size_limit",method=method,bytes_read=None,sha256=None),None)
            return (dict(status=reply.status,method=method,bytes_read=len(b),sha256=digest(b),
                         content_type=reply.headers.get_content_type()),b)
    except HTTPError as exc:
        return (dict(status=exc.code,method=method,bytes_read=None,sha256=None,
                     content_type=exc.headers.get_content_type()),None)
    except (URLError, TimeoutError):
        return (dict(status="transport_error",method=method,bytes_read=None,sha256=None),None)

def parse_summary(raw):
    info=json.loads(raw)
    cols=info["DATA"]
    out={}
    values=[cols["ISO_CNTRY_CODE"],cols["NAME"],cols["REF_COUNT"]]
    if any(len(v)!=info["ROWCOUNT"] for v in values):
        raise ValueError("summary arrays failed count reconciliation")
    for code,count in zip(values[0],values[2]):
        # The UI can display historical aliases for other countries; the two scoped labels must be unique.
        if code not in FIRMS:
            continue
        if type(count) is not int or count < 0 or code in out:
            raise ValueError("invalid or ambiguous country count")
        out[code]=count
    return out

class Selection(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.in_group=False
        self.group_count=0
        self.option=None
        self.lines=[]
    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs)
        if tag=="div" and attrs.get("id")=="lgRefusalOptions":
            self.in_group=True
            self.group_count+=1
        if tag=="loption" and self.in_group:
            self.option=[attrs.get("value",""),[]]
    def handle_data(self,data):
        if self.option is not None:
            self.option[1].append(data)
    def handle_endtag(self,tag):
        if tag=="loption" and self.option is not None:
            self.lines.append((self.option[0],"".join(self.option[1])))
            self.option=None
        if tag=="div":
            self.in_group=False

def parse_selection(raw,country,period,expected):
    page=raw.decode("utf-8",errors="strict")
    label,approved_fei=FIRMS[country]
    if not re.search(r"Refusal Actions by FDA as Recorded in OASIS for\s+"+label+r"\s*</p>",page,re.I):
        raise ValueError("unexpected country or wrong HTML content")
    p=Selection()
    p.feed(page)
    if p.group_count!=1 or len(p.lines)!=expected:
        raise ValueError("country selection is incomplete or does not reconcile")
    keys=set()
    selected=[]
    for entry,line in p.lines:
        values=[x.strip() for x in line.split("||")]
        parts=entry.split("|")
        if len(values)!=5 or len(parts)!=4 or not all(parts[:3]):
            raise ValueError("unrecognized refusal action source grain")
        fei,name,product,date_s,_=values
        dt=datetime.strptime(date_s,"%d-%b-%Y").date().isoformat()
        if dt[:7]!=period:
            raise ValueError("refusal date does not fall in requested period")
        key="|".join(parts+[dt])
        if key in keys:
            raise ValueError("duplicated source line in one country list")
        keys.add(key)
        if fei==approved_fei and IDENTITIES.get(fei)==name.casefold():
            selected.append(dict(id="fda-refusal-line-"+digest(key.encode())[:20],
                     observation_kind="fda_refusal_line",judging_jurisdiction="US",date=dt,
                     reported_manufacturer_country=country,reported_manufacturer_fei=fei,
                     reported_manufacturer_name=name,reported_fda_product_code=product or None,
                     locator=f"FDA legacy Import Refusal Report, country {label}, {period}, exact FEI and refusal date",
                     source_url=LEGACY,status="exact_reported_manufacturer_fei_and_name"))
    return selected

def check_month(period):
    year,month=period.split("-")
    summary_fields=dict(action="facades.getCountryProductList",DYear=year,DMonth=int(month),LType="C")
    metadata, raw=request(LEGACY,summary_fields)
    result=dict(period=period,summary=metadata,countries=[])
    counts=None
    if raw is not None:
        try:
            counts=parse_summary(raw)
        except (ValueError,TypeError,KeyError):
            result["summary"]["status"]="unrecognized_summary"
    for code in FIRMS:
        if counts is None:
            result["countries"].append(dict(country=code,state="unknown",rows_scanned=None,matched=None))
            continue
        if not counts.get(code,0):
            # A successful country list that omits a scoped country is a report-level no-results result only.
            result["countries"].append(dict(country=code,state="report_no_results",rows_scanned=0,matched=0))
            continue
        info,html=request(LEGACY,dict(action="facades.selection",DYear=year,DMonth=int(month),theType="C",
                                    theCode=code,screenSize=1280))
        record=dict(country=code,state="unknown",rows_scanned=None,matched=None,expected_from_summary=counts[code],
                    selection=info)
        if html is not None:
            try:
                matches=parse_selection(html,code,period,counts[code])
                record.update(state="country_month_reconciled",rows_scanned=counts[code],matched=len(matches),
                              source_observations=matches)
            except (ValueError,TypeError,KeyError) as exc:
                record["limit"]=str(exc)
        result["countries"].append(record)
    return result

def month_list():
    return [f"{y}-{m:02d}" for y in range(2014,2024) for m in range(1,13)]

def main(output):
    checks={}
    acquired=[]
    archived_sources=[]
    for label,url in {"modern_dashboard":DASHBOARD,"legacy_intro":INTRO,"legacy_controls":CONTROLS,**ARCHIVES}.items():
        meta,raw=request(url)
        checks[label]=dict(url=url,**meta)
        if label=="legacy_intro" and raw is not None:
            checks[label]["both_missing_groups_listed"]=all(u.rsplit("/",1)[1].encode() in raw for u in ARCHIVES.values())
            checks[label]["month_and_year_selectors"]=all(x in raw for x in (b'id="DMonth"',b'id="DYear"'))
        elif label=="legacy_controls" and raw is not None:
            checks[label]["download_and_search_handlers_visible"]=all(x in raw for x in
              (b"location.href='downloads/'",b"facades.getCountryProductList",b"facades.selection"))
        elif label=="modern_dashboard" and raw is not None:
            checks[label]["download_control_labels_in_page"]=all(x in raw for x in (b"Entire Dataset",b"Filtered Data"))
        elif label in ARCHIVES and raw is not None:
            try:
                receipt,records=scan_archive(label,raw)
                archived_sources.append(receipt)
                acquired.extend(records)
                checks[label]["validated_archive_rows"]=receipt["counts"]["scanned"]
            except Exception as exc:
                # A success status can still be an HTML error or a nonmatching archive. Publish no claims from it.
                checks[label]["classification"]="unsupported_archive"
                checks[label]["archive_error_type"]=type(exc).__name__
    # Both positive controls independently reconcile the report against previously validated original ZIP rows.
    target=json.loads(RELEASE.read_text())["trade_observations"]
    controls=[]
    for row in target:
        control=check_month(row["date"][:7])
        control["expected_id"]=row["id"]
        control["reconciled_original_id"]=any(r["id"]==row["id"] for c in control["countries"] for r in c.get("source_observations",[]))
        controls.append(control)
    with ThreadPoolExecutor(max_workers=4) as pool:
        periods=list(pool.map(check_month,month_list()))
    all_scopes=[c for p in periods for c in p["countries"]]
    matched={r["id"]:r for c in all_scopes for r in c.get("source_observations",[])}
    if len(matched)!=sum(c["matched"] or 0 for c in all_scopes):
        raise ValueError("a selected source line appears in multiple monthly country bins")
    output_js=dict(
        schema_version="0.1",recorded_at=datetime.now(timezone.utc).isoformat(timespec="seconds"),
        sources=checks,
        published_dashboard_ui_observation=dict(url=DASHBOARD,source_method="official page indexed text",
            observation_date="2026-12-01",status="documented_controls_not_exported",
            refusal_date_floor="2016-10-01",offered_controls=["Entire Dataset","Filtered Data"],
            api_credentials_required=True,verified_export_bytes=False),
        controls=controls,periods=periods,
        totals=dict(attempted_country_months=len(all_scopes), reconciled_country_months=sum(c["rows_scanned"] is not None for c in all_scopes),
            report_no_results_country_months=sum(c["state"]=="report_no_results" for c in all_scopes),
            unknown_country_months=sum(c["rows_scanned"] is None for c in all_scopes),
            observed_refusal_lines=sum(c["rows_scanned"] or 0 for c in all_scopes),
            exact_unique_id_observations=len(matched),
            positive_controls_reconciled=sum(c["reconciled_original_id"] for c in controls)),
        national_group_totals_proven=None,refusal_rate=None,
        official_zip_recoveries=archived_sources,archive_observations=acquired,trade_observations=list(matched.values()),
        limitations=[
            "France and Ireland monthly legacy report scope only, screening only two exact publicly documented FEI/name pairs.",
            "A successful no-results outcome is only for the queried FDA country/month report; inaccessible or unreconciled results remain unknown.",
            "Neither the missing ZIP national totals nor company-wide refusals or rates can be inferred from the scoped UI screen.",
            "An FDA refusal source line does not establish a physical shipment, legal product origin, importer of record, exact SKU or broader compliance.",
            "No raw report payloads or unrelated manufacturers are redistributed."
        ])
    output.write_text(json.dumps(output_js,sort_keys=True,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(output_js["totals"],sort_keys=True))

if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--output",type=Path,default=Path("lanes/g/refusal-gap-probe.json"))
    args=ap.parse_args()
    main(args.output)
