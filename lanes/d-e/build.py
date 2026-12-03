#!/usr/bin/env python3
"""Build the D/E product/document pilot. Original public assets remain local."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import hashlib
from html import unescape
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urlencode

HERE = Path(__file__).resolve().parent
PLAN = json.loads((HERE / "source-plan.json").read_text())
FDA = "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID="
SUMMARY = "https://www.accessdata.fda.gov/cdrh_docs/pdf13/K130090.pdf"
GUDID = "https://accessgudid.nlm.nih.gov/devices/03607450589900"


def vn_url(row):
    prefix = "_vanbancongbo_WAR_trangthietbiyteportlet_"
    return "https://vimda.moh.gov.vn/web/guest/van-ban-cong-bo?" + urlencode({
        prefix + "hoSoId": row["dossier"], prefix + "vanBanId": row["declaration"],
        prefix + "jspPage": "/html/ttbyte/portlet/vanbancongbo/xemhoso_tuybien.jsp",
        "p_p_id": "vanbancongbo_WAR_trangthietbiyteportlet", "p_p_lifecycle": 0,
    })


def render(path):
    return subprocess.run(["pdftotext", "-layout", str(path), "-"], check=True,
                          capture_output=True).stdout.decode("utf-8")


def plain(html):
    return " ".join(unescape(re.sub(r"<[^>]+>", " ", html)).split())


def require(condition, message):
    if not condition:
        raise ValueError(message)


def catalogue_refs(pages, refs):
    found = {ref: [] for ref in refs}
    for index, page in enumerate(pages, 1):
        for row in page.splitlines():
            match = re.match(r"^\s*(\d{5})\s+", row)
            if match and match[1] in found:
                found[match[1]].append((index, row))
    return found


def fetch_assets(directory):
    directory.mkdir(parents=True, exist_ok=True)
    assets = {c["file"]: c["url"] for c in PLAN["catalogues"]}
    assets.update({f["file"]: FDA + f["id"] for f in PLAN["fda"]})
    assets.update({"fda13.pdf": SUMMARY, "gudid.html": GUDID})
    def fetch(pair):
        filename, url = pair
        output = directory / filename
        partial = output.with_suffix(output.suffix + ".tmp")
        subprocess.run(["curl", "-fLsS", "--connect-timeout", "8", "--max-time", "45",
                        url, "-o", str(partial)], check=True)
        partial.replace(output)
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(fetch, assets.items()))


def build(directory):
    tables = {k: [] for k in (
        "product_families", "products", "product_variants", "product_registrations",
        "product_components", "materials", "product_material_evidence",
        "source_documents", "evidence_claims", "source_coverage", "ingestion_runs",
    )}
    def add(table, **data):
        tables[table].append(data)
        return data["id"]

    def doc(key, title, url, publisher, vintage, filename=None):
        raw = (directory / filename).read_bytes() if filename else None
        return add("source_documents", id="doc:de:" + key, title=title, url=url,
                   publisher=publisher, vintage=vintage, retrieval_date=PLAN["retrieval_date"],
                   sha256=hashlib.sha256(raw).hexdigest() if raw else None,
                   bytes_downloaded=len(raw) if raw else None,
                   access_method="original_bytes_verified" if raw else "official_indexed_record_only",
                   rights_status="link_and_factual_summary_only", public=True)

    def claim(key, subject, document, locator, fact, limitations, scope, date_value=None, **extra):
        return add("evidence_claims", id="claim:de:" + key, subject_id=subject,
                   document_id=document, locator=locator, fact=fact, limitations=limitations,
                   scope=scope, observation_date=date_value, status="directly_documented", **extra)

    families = {
        "sta-reducer": "STA reagent-vial reducers",
        "ta-platelet-aggregometers": "TA platelet aggregometers",
        "sta-coagulation-analyzers": "STA coagulation analyzers",
    }
    for key, name in families.items():
        add("product_families", id="family:stago:" + key, name=name, classification="editorial_group")
    products = {}
    for p in PLAN["products"]:
        pid = add("products", id="product:stago:" + p["key"], name=p["name"],
                  family_id="family:stago:" + p["family"])
        products[p["key"]] = (pid, p)
    by_ref = {p["ref"]: (pid, p) for pid, p in products.values() if p["ref"]}

    source_matches = 0
    for catalog in PLAN["catalogues"]:
        key = catalog["key"]
        pages = render(directory / catalog["file"]).split("\f")
        matches = catalogue_refs(pages, catalog["refs"])
        did = doc(key, catalog["title"], catalog["url"], catalog["publisher"], catalog["edition"], catalog["file"])
        for ref, rows in matches.items():
            source_matches += len(rows)
            require(rows, f"{key}: expected allowlisted REF {ref}")
            pid, p = by_ref[ref]
            names = [p["name"].split()[-1]] if ref.startswith("00") else [p["name"]]
            require(any(all(n.casefold() in row.casefold() for n in names) for _, row in rows),
                    f"{key}: no matching name for {ref}")
            variant = add("product_variants", id=f"variant:stago:{key}:{ref}", product_id=pid,
                          ref=ref, market=catalog["market"], edition=catalog["edition"],
                          scope="catalogue_observation", evidence_id=f"claim:de:{key}:{ref}",
                          document_id=did, pdf_pages=sorted({page for page, _ in rows}))
            description = f"{p['name']} appears as catalogue reference {ref}."
            if ref.startswith("00"):
                require(any(re.search(r"pl[aá]stic|plastic", row, re.IGNORECASE) and "100" in row
                            for _, row in rows), f"{key}: expected generic plastic and pack size for {ref}")
                description += " The catalogue describes a plastic vial insert, in a box of 100."
            claim(f"{key}:{ref}", variant, did, "PDF page(s) " + ", ".join(
                      map(str, sorted({page for page, _ in rows}))), description,
                  "Catalogue entry only; no local authorization, lot, shipment, or full material composition established.",
                  "exact_reference")

    mat = add("materials", id="material:de:plastic-unspecified", name="Plastic (polymer unspecified)",
              specificity="generic_material_class", identifiers=[])
    for ref in ("00760", "00797", "00801"):
        pid, p = by_ref[ref]
        variant = f"variant:stago:na:{ref}"
        component = add("product_components", id=f"component:de:na:{ref}:vial-insert",
                        variant_id=variant, product_id=pid, name="Vial insert", role="physical_component",
                        evidence_id=f"claim:de:na:{ref}")
        add("product_material_evidence", id=f"material-evidence:de:na:{ref}", component_id=component,
            variant_id=variant, material_id=mat, relationship="component_material",
            scope="exact_reference_catalogue_edition", evidence_id=f"claim:de:na:{ref}",
            specification=None, limitations="Catalogue descriptor only; no polymer, additive, SDS, IFU, or lot identification.")

    for listing in PLAN["fda"]:
        number = listing["id"]
        data = plain((directory / listing["file"]).read_text(errors="replace"))
        pid, p = products[listing["product"]]
        event = date.fromisoformat(listing["decision_date"])
        for expected in (number, p["name"], listing["reported_applicant"], event.strftime("%m/%d/%Y"),
                         listing["product_code"], "Substantially Equivalent"):
            require(expected.casefold() in data.casefold(), f"{number}: missing {expected}")
        did = doc(number.lower(), f"FDA 510(k) {number}", FDA + number, "FDA", event.isoformat(), listing["file"])
        rid = add("product_registrations", id="reg:us:fda:510k:" + number, product_id=pid,
                  variant_id=None, market="US", identifier=number, record_type="510k_clearance",
                  scope="named_device", decision_date=event.isoformat(), product_code=listing["product_code"],
                  reported_applicant=listing["reported_applicant"], evidence_id=f"claim:de:{number.lower()}")
        claim(number.lower(), rid, did, "Device / Applicant / Decision fields",
              f"FDA records a substantial-equivalence decision for {p['name']} with applicant {listing['reported_applicant']}.",
              "Historical premarket decision on the named device, not every model, current authorization elsewhere, or shipment.",
              "named_device", event.isoformat())

    summary_text = render(directory / "fda13.pdf")
    require("510(k) Summary" in summary_text and "STA Compact Max" in summary_text and
            re.search(r"K\s*093\s*167", summary_text) is not None, "K130090 original summary: expected device and predicate")
    did = doc("k130090-summary", "FDA-hosted STA Compact Max 510(k) summary",
              SUMMARY, "FDA-hosted applicant submission", "2013", "fda13.pdf")
    claim("k130090-summary", products["sta-compact-max"][0], did, "PDF pages 2 and 5, sections B–C and G",
          "The applicant identifies STA Compact Max as the subject device and STA Compact K093167 as its predicate.",
          "Predicate is not the same model; no exact REF, UDI-to-510(k) bridge, formulation or trade inference.",
          "named_device")

    gudid = plain((directory / "gudid.html").read_text(errors="replace"))
    require(all(x in gudid for x in ("STA Compact Max", "Version or Model: 58990",
                                      "Primary DI Number: 03607450589900",
                                      "Premarket Submission Number Not Available/Not Released")),
            "AccessGUDID: expected model, DI and unreleased premarket number")
    did = doc("gudid-03607450589900", "AccessGUDID STA Compact Max device record",
              GUDID, "NLM / FDA AccessGUDID", None, "gudid.html")
    pid = products["sta-compact-max"][0]
    variant = add("product_variants", id="variant:stago:us:model:58990", product_id=pid,
                  ref=None, model="58990", market="US", edition=None, scope="udi_device_model",
                  evidence_id="claim:de:gudid-03607450589900", document_id=did)
    rid = add("product_registrations", id="reg:us:gudid:03607450589900", product_id=pid,
              variant_id=variant, market="US", identifier="03607450589900", record_type="udi_di",
              scope="model", evidence_id="claim:de:gudid-03607450589900")
    claim("gudid-03607450589900", rid, did, "Device Identifier Information / FDA Premarket Submission",
          "The record identifies model 58990 and primary device identifier 03607450589900. The catalogue number is blank.",
          "No direct premarket submission number is displayed; no authorization or shipment is inferred from UDI.",
          "model")

    for row in PLAN["vietnam"]:
        n, ref = row["declaration"], row["ref"]
        pid, p = by_ref[ref]
        did = doc("vn-" + n, f"Vietnam device declaration {row['letter']}",
                  vn_url(row), "Vietnam Ministry of Health medical device portal", row["publication_date"])
        variant = add("product_variants", id=f"variant:stago:vn:{ref}", product_id=pid,
                      market="VN", ref=ref, edition=None, scope="market_declaration_reference",
                      evidence_id=f"claim:de:vn-{n}", document_id=did)
        rid = add("product_registrations", id=f"reg:vn:declaration:{n}", product_id=pid,
                  variant_id=variant, identifier=n, record_type="published_device_declaration",
                  market="VN", scope="exact_reference", dossier=row["dossier"],
                  declaration_date=row["declaration_date"], publication_date=row["publication_date"],
                  reported_class=row["class"], evidence_id=f"claim:de:vn-{n}")
        claim("vn-" + n, rid, did, "Published declaration / product reference and manufacturing establishment",
              f"The published declaration lists {p['name']} REF {ref} as class {row['class']} and "
              f"names {row['manufacturer']} at {row['reported_manufacturing_address']} as manufacturing establishment.",
              "Vietnam declaration only. The portal was inspected via its indexed official text; raw HTML and attachments were not retrieved. No FEI, U.S. manufacturing/lot or trade determination.",
              "exact_reference", row["publication_date"], reported_manufacturer=row["manufacturer"],
              reported_manufacturing_address=row["reported_manufacturing_address"],
              reported_device_owner=row.get("reported_device_owner"))

    for key, label, status, detail in (
        ("catalogue", "Commercial catalogues", "validated", "Three source editions; five allowlisted references, no completeness claim."),
        ("fda", "United States premarket and device identifier records", "validated", "Two 510(k) rows and one UDI-DI; UDI is not directly linked to a 510(k)."),
        ("vn", "Vietnam published declarations", "accessed", "Three official indexed records; direct original HTML returned HTTP 503."),
        ("ifu", "Instructions for use and safety data sheets", "blocked", "No verified original IFU or SDS in pilot. Dossier 721083 is not evidence for REF 58832, despite the file title listed on its page."),
        ("material", "Chemical and species identities", "not_evaluated", "Only generic plastic is sourced. No polymer, additive, taxon, or analyte-as-ingredient rows."),
    ):
        add("source_coverage", id=f"coverage:de:{key}", name=label, status=status, scope=detail)

    variant_count = sum(r["scope"] == "catalogue_observation" for r in tables["product_variants"])
    add("ingestion_runs", id="run:de:pilot:2026-12-01", input_count=10, source_downloaded=7,
        source_indexed_only=3, source_rejected=0, source_accepted=10, catalogue_occurrences=source_matches,
        catalogue_deduped=source_matches - variant_count, catalogue_accepted=variant_count,
        catalogue_rejected=0, scope="Allowlisted pilot only", command="python lanes/d-e/build.py --source-dir /tmp/ti-de-sources --fetch")
    payload = {"schema_version": "de-pilot-v0.1", "release_id": "stago-de-pilot-2026-12-01",
               "organization_id": "org:stago", "creation_date": PLAN["retrieval_date"],
               "upstream_commits": [], "table_counts": {k: len(v) for k, v in tables.items()}, "tables": tables}
    return payload


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-dir", type=Path, required=True)
    parser.add_argument("--fetch", action="store_true")
    parser.add_argument("--output", type=Path, default=HERE / "release.json")
    args = parser.parse_args()
    if args.fetch:
        fetch_assets(args.source_dir)
    payload = build(args.source_dir)
    args.output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
