#!/usr/bin/env python3
"""Project exact, public USITC references from a pinned ImportDemo source; never assign a duty."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import runpy
import subprocess
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen
from urllib.parse import urlsplit

PIN = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
UPSTREAM = "https://github.com/jhennessy-pharm3r/ImportDemo"
HEAD = "2026HTSRev23"
HEADINGS = {"3822", "9018", "9027"}
COLUMNS = ("general","special","other")
PATHS = {
    "data/regulated/hts_reference.json":"e127f018d63cc7ff57f45d66080181c47415f897148728112fadece12fc57e2d",
    "data/regulated/hts_normalized_history.json":"0edcfdf668f73123901cf375a60215db14d894928f6ae78a7a880559721a92c4",
    "scripts/normalize_stago_hts_history.py":"92606ab0352f3687630ff9c63bcbe58a7fc2d4f37cd1dcbf704a8a05cf217296",
    "reports/regulated/hts-normalized-history-audit.json":"15b6ad3584b887eb367a8b141cd5eeb67dc7f4a4dcb4ba6aab9de73af1710b44",
}
DATED_JSON = {
    "2025HTSRev32":("aa2056b68dc18a815fb8f467453dbdf457d73f2b495d3cb2499b3028527743d3",36148),
    "2026HTSRev3":("fae12fab3c47b54cfb5db7325478d222409adbcfa8a10812fa2af0d213dff07e",35722),
    "2026HTSRev4":("0273ec6e6251479a3fc5056e2ed1d4f737fa7ee0675bc37c122364cc7a5732a3",35733),
    "2026HTSRev20":("bea73f235732215a4bfab973be7495c16c450c65b78e40f58324031ebf092a09",35805),
    "2026HTSRev23":("532e0c00ff4300e1e0844b7e4e46d38769f5e66575ad552964d73a12ceabd709",35805),
}
DISCLAIMER = (
    "U.S. statistical classification reference only, not a Stago or product classification. "
    "Source duty-column text does not determine eligibility, origin, Chapter 99, PGA flags or applicable duty. "
    "FDA product codes, catalogue REF, FEI and entry lines do not assign HTSUS codes or establish shipments."
)

def digest(data):
    return hashlib.sha256(data).hexdigest()

def require(ok, message):
    if not ok:
        raise ValueError(message)

def original(url, expected):
    u=urlsplit(url)
    require(u.scheme=="https" and u.netloc in ("hts.usitc.gov","www.usitc.gov"), "only original USITC inputs authorized")
    with urlopen(url,timeout=35) as response:
        raw=response.read(24_000_001)
    require(len(raw)<=24_000_000 and digest(raw)==expected,"official source bytes differ from the pin")
    return raw

def pinned(root, path):
    raw=subprocess.check_output(["git","-C",str(root),"show",PIN+":"+path])
    require(digest(raw)==PATHS[path],"upstream pin mismatch: "+path)
    return raw

def norm(value):
    return re.sub(r"\s+","",str(value or ""))

def field_columns(obj):
    return {k:(obj or {}).get(k) for k in COLUMNS}

def verify_current(ref, official):
    require(len(official)==35805,"unexpected official JSON export row count")
    rr={r["digits"]:r for r in ref["records"]}
    seen=set()
    for n,raw in enumerate(official):
        digits=str(raw.get("htsno") or "").replace(".","")
        if not (digits[:4] in HEADINGS and len(digits) in (4,6,8,10)):
            continue
        require(digits in rr and digits not in seen,"unexpected or duplicate official JSON code")
        seen.add(digits)
        r=rr[digits]
        require(r["source_row_index"]==n and r["htsus"]==raw["htsno"],"official JSON code/index mismatch")
        require(field_columns(r["published_duty_columns"])=={k:raw.get(k) or None for k in COLUMNS},
                "official JSON duty column mismatch")
    require(seen==set(rr),"incomplete JSON comparison")

def verify_pdfs(root, ref, history, audit):
    path="scripts/normalize_stago_hts_history.py"
    pinned(root,path)
    src=root/path
    require(digest(src.read_bytes())==PATHS[path],"checkout normalizer differs from the pin")
    extract=runpy.run_path(str(src))["extract"]
    expect={(e["release"],r["digits"]):r for e in history["releases"] for r in e["records"]}
    seen=set()
    with ThreadPoolExecutor(max_workers=4) as pool:
        reports=list(pool.map(extract,ref["historical_archive_documents"]["records"]))
    require(len(reports)==10,"archive count drift")
    for report in reports:
        require(not report["unresolved_parent_rows"],"unresolved official PDF row")
        recorded=next(a for a in audit["records"] if (a["release"],a["chapter"])==(report["release"],report["chapter"]))
        require(json.loads(json.dumps(report["parents"]))==recorded["parents"],"official PDF parent-cell locator replay mismatch")
        for row in report["records"]:
            k=report["release"],row["digits"]
            require(k in expect and k not in seen,"unexpected or duplicate PDF code")
            seen.add(k)
            source=expect[k]
            for field in ("htsus","source_pdf_page","source_pdf_sha256","source_code_row_y",
                          "description_excerpt","unit_excerpt","published_duty_columns"):
                require(row[field]==source[field],"official PDF row replay mismatch")
    require(seen==set(expect),"incomplete PDF replay")

def dated_json(arg):
    edition,(sha,total)=arg
    y,r=re.fullmatch(r"(\d{4})HTSRev(\d+)",edition).groups()
    url=f"https://www.usitc.gov/sites/default/files/tata/hts/hts_{y}_revision_{r}_json.json"
    raw=original(url,sha)
    data=json.loads(raw)
    require(isinstance(data,list) and len(data)==total,"unexpected dated USITC JSON row count")
    scope={}
    for n,item in enumerate(data):
        code=str(item.get("htsno") or "").replace(".","")
        if code[:4] not in HEADINGS or len(code) not in (4,6,8,10): continue
        require(code not in scope,"duplicate dated JSON code")
        scope[code]=(n,item)
    require(len(scope)==125 and sum(len(k)==10 for k in scope)==94,"dated JSON heading scope drift")
    return edition,dict(url=url,sha256=sha,source_bytes=len(raw),source_rows=total),scope

def pdf_endnotes(doc):
    import fitz
    raw=original(doc["url"],doc["sha256"])
    notes={}
    with fitz.open(stream=raw,filetype="pdf") as pdf:
        for p in pdf:
            for line in p.get_text().splitlines():
                m=re.fullmatch(r"\s*(\d{1,2})/\s+(See\s+.+?)\s*",line,re.I)
                if m:
                    marker,text=m.groups()
                    require(marker not in notes or notes[marker]["text"]==text,"ambiguous official PDF marker")
                    notes[marker]=dict(marker=marker,text=text,page=p.number+1)
    return notes

def adjudicate_slots(published,code,scope,doc,notes_cache):
    row_index,row=scope[code]
    parent_index,parent=scope.get(code[:8],(None,{}))
    output={}
    annotated=[]
    mismatches=[]
    for col in COLUMNS:
        p=published[col]
        from_parent=bool(not row.get(col) and parent.get(col))
        i,source=(parent_index,parent) if from_parent else (row_index,row)
        j=source.get(col) or None
        output[col]=dict(text=j,row_index=i,source_code=source["htsno"],
                         origin="parent" if from_parent else ("child" if j is not None else "blank"))
        if norm(p)==norm(j): continue
        pattern=r"(?<!\S)(\d{1,2})/(?!\S)"
        markers=re.findall(pattern,p or "")
        candidates=[n["value"] for n in (source.get("footnotes") or [])
                    if col in n.get("columns",[]) and n.get("type")=="endnote"]
        if len(markers)!=1 or norm(re.sub(pattern,"",p or ""))!=norm(j) or not candidates:
            mismatches.append(dict(column=col,pdf_text=p,json_text=j,reason="unexplained_source_difference"))
            continue
        if doc["id"] not in notes_cache: notes_cache[doc["id"]]=pdf_endnotes(doc)
        note=notes_cache[doc["id"]].get(markers[0])
        structured_endnote=next((n for n in candidates if note and norm(note["text"])==norm(n)),None)
        if not note or structured_endnote is None:
            mismatches.append(dict(column=col,pdf_text=p,json_text=j,reason="printed_marker_not_corroborated"))
            continue
        annotated.append(dict(column=col,pdf_note_marker=note["marker"],pdf_note_page=note["page"],
                              printed_pdf_endnote_text=note["text"],structured_endnote_text=structured_endnote,
                              structured_source_code=source["htsno"],structured_row_index=i))
    return output,annotated,mismatches

def build(root,verify_originals=False):
    ref=json.loads(pinned(root,"data/regulated/hts_reference.json"))
    hist=json.loads(pinned(root,"data/regulated/hts_normalized_history.json"))
    audit=json.loads(pinned(root,"reports/regulated/hts-normalized-history-audit.json"))
    parent_lookup={(r["release"],r["chapter"],p["hts8"]):p for r in audit["records"] for p in r["parents"]}
    require(len(audit["records"])==10 and len(parent_lookup)==sum(len(r["parents"]) for r in audit["records"]),"ambiguous PDF parent locator")
    require(ref["release_metadata"]["name"]==HEAD,"unexpected structured edition")
    current={r["digits"]:r for r in ref["records"]}
    current10={k:r for k,r in current.items() if len(k)==10}
    require(len(current)==125 and len(current10)==94,"unexpected structured scope")
    source=ref["export_diagnostic"]
    if verify_originals:
        verify_current(ref,json.loads(original(source["url"],source["source_sha256"])))
        verify_pdfs(root,ref,hist,audit)
    docs=[]
    editions=[]
    n_checked=0
    source_check=[]
    with ThreadPoolExecutor(max_workers=4) as pool:
        dated={e:(m,x) for e,m,x in pool.map(dated_json,DATED_JSON.items())}
    note_maps={}
    for rel in hist["releases"]:
        edition=rel["release"]
        ids={}
        dated_meta,dated_scope=dated[edition]
        remaining=[]
        raw_differences=0
        explained=0
        for d in rel["source_documents"]:
            ident="usitc-pdf-"+edition.lower()+"-"+d["chapter"]
            require(d["url"].startswith("https://hts.usitc.gov/") and re.fullmatch(r"[0-9a-f]{64}",d["sha256"]),
                    "invalid reference source")
            docs.append(dict(id=ident,edition=edition,chapter=d["chapter"],sha256=d["sha256"],url=d["url"],
                             page_scope=d["checked_table_pages"],statistical_rows=d["statistical_rows"]))
            ids[d["chapter"]]=docs[-1]
        rows=[]
        for r in rel["records"]:
            code=r["digits"]
            heading=r["heading"]
            require(len(code)==10 and code[:4]==heading and heading in HEADINGS,"out-of-scope code")
            require(r["product_assignment_verified"] is False and r["applicable_duty_verified"] is False,
                    "product or duty attribution not admissible")
            chapter="38" if heading=="3822" else "90"
            doc=ids[chapter]
            require(doc["sha256"]==r["source_pdf_sha256"] and doc["url"]==r["source_url"]
                    and r["source_pdf_page"] in doc["page_scope"],"unresolved PDF scope or digest")
            cols=field_columns(r["published_duty_columns"])
            require(all(cols[k] is not None for k in ("general","other")),"unknown source duty column")
            if edition==HEAD:
                o=current10[code]
                cols_own=field_columns(o["published_duty_columns"])
                cols_parent=field_columns(o["parent_published_duty_columns"])
                require(all(norm(cols[k])==norm(cols_own[k] or cols_parent[k]) for k in COLUMNS),
                        "structured versus printed source columns disagree")
                n_checked+=3
            pdf_parent=parent_lookup[(edition,chapter,r["hts8"])]
            require(pdf_parent["published_duty_columns"]==cols and pdf_parent["source_page"] in doc["page_scope"],
                    "statistical context diverges from printed PDF parent-rate row")
            own_index,own=dated_scope[code]
            parent_pair=dated_scope.get(code[:8])
            def as_json_row(index,data):
                return dict(htsus=data["htsno"],row_index=index,
                            own_columns={k:data.get(k) or None for k in COLUMNS},raw_own_columns=field_columns(data))
            row=dict(htsus=r["htsus"],digits=code,heading=heading,hts8=r["hts8"],
                     description_excerpt=r["description_excerpt"],unit_excerpt=r["unit_excerpt"],
                     pdf_statistical_row=dict(htsus=r["htsus"],source_id=doc["id"],page=r["source_pdf_page"],
                                              row_y=r["source_code_row_y"]),
                     pdf_parent_rate_row=dict(htsus=pdf_parent["hts8"],source_id=doc["id"],page=pdf_parent["source_page"],
                                             cell_locator=pdf_parent["source_coordinates"],published_columns=cols),
                     structured_child_row=as_json_row(own_index,own),
                     structured_parent_row=as_json_row(*parent_pair) if parent_pair else None)
            record,explained_notes,issues=adjudicate_slots(cols,code,dated_scope,doc,note_maps)
            raw_differences+=len(explained_notes)+len(issues)
            explained+=len(explained_notes)
            remaining.extend(dict(digits=code,**issue) for issue in issues)
            row.update(structured_comparison_columns=record)
            if explained_notes:
                row.update(print_annotations=explained_notes)
            if issues:
                row.update(source_differences=issues)
            rows.append(row)
        require(len(rows)==94 and len({r["digits"] for r in rows})==94 and len(ids)==2,"edition row or chapter scope drift")
        source_check.append(dict(edition=edition,compared_slots=3*len(rows),raw_differences=raw_differences,
                                 endnote_matches=explained,unresolved_differences=remaining))
        editions.append(dict(id=edition,title=rel["release_title"],structured_source=dated_meta,source_interval_start=rel["release_start_date"],
                             source_interval_end=rel["release_end_date"],rows=rows))
    require(len(editions)==5 and len(docs)==10 and n_checked==282,"release scope or comparison count drift")
    require(not any(x["unresolved_differences"] for x in source_check),"dated source differences unresolved; stop for review")
    require(len({e["id"] for e in editions})==5 and len({d["id"] for d in docs})==10,"duplicate edition or source")
    return dict(schema_version="0.2",upstream_commit=PIN,
                upstream_inputs=[dict(path=k,sha256=v,url=f"{UPSTREAM}/blob/{PIN}/{k}") for k,v in PATHS.items()],
                scope=dict(jurisdiction="US",headings=sorted(HEADINGS),grain="USITC edition × ten-digit statistical code",
                           reference_only=True,limitations=DISCLAIMER),
                official_archive_index="https://www.usitc.gov/harmonized_tariff_information/hts/archive/list",
                official_current_json=dict(id="usitc-full-export-2026-rev23",url=source["url"],
                  sha256=source["source_sha256"],source_bytes=source["source_bytes"],source_rows=source["source_rows"]),
                benchmark=dict(current_edition=HEAD,current_statistical_rows=94,current_source_column_comparisons=n_checked,
                   mismatches=0,all_edition_source_observations=470,chapter_documents=10,
                   historic_independent_structured_comparison=True,dated_source_checks=source_check),
                documents=docs,editions=editions,
                product_classification=None,origin_eligibility=None,duty_payable=None,shipment_facts=None)

def main():
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument("--upstream-git",required=True,type=Path)
    args.add_argument("--verify-originals",action="store_true",help="Public network replay; requires PyMuPDF")
    a=args.parse_args()
    print(json.dumps(build(a.upstream_git,a.verify_originals),sort_keys=True,ensure_ascii=False,separators=(",",":")))

if __name__=="__main__":
    main()
