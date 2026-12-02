"""Replay an administrative source eligibility ledger, never an exposure query."""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re
import unicodedata

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
FT="2aea8d8b31b932d46ca78e05099eec5098bb5b49"
ID="d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
TI="d22564ec10d97ec7a0e204e6c05bbe0f71c3852a"
FILES={
    "roster.json":("ImportDemo",ID,"data/stago/facility_registry.json"),
    "ca.json":("FacilityTest",FT,"web/registry/canada-npri.json"),
    "ie.json":("FacilityTest",FT,"web/registry/ireland-leap.json"),
    "noaa.json":("FacilityTest",FT,"web/ingestion/noaa-storm-events.json"),
    "flood.md":("FacilityTest",FT,"docs/LANE_A_INSTALLATION_HANDOFF.md"),
    "whp.md":("FacilityTest",FT,"docs/LANE_A_WHP2023_NATIONAL_RASTERS.md"),
    "coverage.md":("FacilityTest",FT,"docs/COVERAGE.md"),
}
BASELINE="lanes/b-c-h-organization-eligibility/ledger.json"
BASELINE_SHA="edb4f614b92b1af2381e5e04476019a1b3b32757d3c16ff5b5abaa2b1463a0ad"
NRW="lanes/l-nrw-building-address-eligibility/receipt.json"
NRW_SHA="5d73a933f956a08b93eadc0392ce72ec04ed5576bfae6a644fa408a87427cc75"
US_ADMIN={"STAGO-001":"2245451","STAGO-002":"3014240198","STAGO-003":"3004737529"}
CATALOGS={
    "ca.json":{"country":"CA","id":"canada-npri", "count":7715, "candidates":["STAGO-027"],
               "publisher":"Environment and Climate Change Canada","generated_at":"2026-10-21T19:07:07+00:00",
               "publisher_metadata":"https://open.canada.ca/data/en/dataset/3b7dd693-52dc-4e55-828f-37c8172f009b",
               "rights":"Official metadata lists Open Government Licence – Canada. Facts and scope only; no source data assets republished.",
               "grain":"One Canada NPRI reporting location; reporting scope 2024, not the population of establishments.",
               "native_key":"NPRI reporting location identifier, not an FDA FEI or legal entity ID",
               "vintage":"2024 reporting year"},
    "ie.json":{"country":"IE","id":"ireland-leap", "count":6708, "candidates":["STAGO-007","STAGO-009"],
               "publisher":"Ireland Environmental Protection Agency","generated_at":"2026-11-30T19:29:59+00:00",
               "publisher_metadata":"https://data.epa.ie/api-list/leap-open-data/",
               "rights":"Publisher documents public Open Data API. This receipt admits metadata only; no permission for unrelated correspondence or raw asset republication asserted.",
               "grain":"One published licence profile (not an establishment/site or compliance determination).",
               "native_key":"Profile GUID, not a Companies Registration Office legal identifier; profile numbers are not unique in the pinned export.",
               "vintage":"Pinned upstream export only; heterogeneous licence dates, not one effective date"},
}


def require(ok,message):
    if not ok:
        raise ValueError(message)


def key(value):
    value=unicodedata.normalize("NFKC",value).casefold()
    # No alias rewriting, token subset, postcode, transliteration or fuzzy score.
    return " ".join(re.findall(r"[^\W_]+",value,re.UNICODE))


def scope_status(subject_country, geographical_grain, source_country="US"):
    """No affirmative exposure link is available from this metadata lane."""
    if not subject_country or geographical_grain=="inventory_lead":
        return "unassessed_location"
    if subject_country!=source_country:
        return "outside_documented_source_geography"
    if geographical_grain in {"filed_address","mapped_business_address"}:
        return "administrative_only_unassessed"
    return "unassessed_link"


def token_screen(catalog, expected, candidates):
    fields=catalog["fields"]
    i,j,k=(fields.index(slot) for slot in ("name","company","country"))
    id_position=fields.index("id")
    aliases={cid:key(candidates[cid]["name"]) for cid in expected["candidates"]}
    tokens=sorted(set(aliases.values()))
    rows=catalog["rows"]
    require(len(rows)==expected["count"]==catalog["summary"]["source_rows"],"Pinned catalogue count changed")
    require(all(len(row)==len(fields) and row[k]==expected["country"] for row in rows),"Nonconforming catalogue scope")
    require(len({row[id_position] for row in rows})==len(rows),"Changed primary native catalogue keys")
    hits=set()
    for r in rows:
        for name in (r[i],r[j]):
            if isinstance(name,str) and key(name) in tokens:
                hits.add(r[id_position])
    require(not hits,"A name-only lead requires additional rights/identity review; never auto-admit")
    return {
        "id":expected["id"], "publisher":expected["publisher"], "publisher_metadata":expected["publisher_metadata"],
        "rights":expected["rights"],"upstream_extract_timestamp":catalog["generated_at"],"vintage":expected["vintage"],
        "scope":expected["country"],"grain":expected["grain"],"native_key":expected["native_key"],
        "pinned_catalogue_rows_screened":len(rows),"discovery_candidates_tested":expected["candidates"],
        "distinct_normalized_labels_tested":len(tokens),"exact_normalized_label_candidate_hits":len(hits),
        "status":"scoped_name_nonmatch_legal_link_unassessed",
    }


def hazard_sources(raw,noaa):
    f,w=raw["flood.md"].decode(),raw["whp.md"].decode()
    coverage=raw["coverage.md"].decode()
    require(all(term in coverage for term in ("2024 facility-reporting feature layer","reported location",
                                              "No NPRI source record is automatically merged")),
            "Prior FacilityTest no-link caveat changed")
    for text,terms in [
        (f,("39987050225","12515934383","4 of these 34","5,813,220","35,304",
            "1008b6d10c3635c6549dba3d1893381c2e6ed266c59b5fe8648cf5a6dea4b185")),
        (w,("7f10f1f8dd97551b8be1458fe0ec924df60b2cea7ece2d1af4c3c1166d1895ab","368,424,961","July 17, 2024","270m","largely from 2020")),
    ]:
        require(all(t in text for t in terms),"Pinned public upstream documentation changed")
    partitions=noaa["year_partitions"]
    require(noaa["record_years"]==[2023,2024,2025,2026] and sum(p["records"] for p in partitions)==noaa["records"]==282051
            and noaa["state"]=="staged_source_artifact","Spurious NOAA vintage or count")
    return [
        {"id":"fema-nfhl-window-qa","publisher":"FEMA","metadata":"https://www.fema.gov/sites/default/files/documents/fema_national-flood-hazard-layer_112021.pdf",
         "rights_reference":"https://gis.fema.gov/",
         "scope":"US; only six small windows in the frozen upstream QA bundle",
         "grain":"FEMA NFHL S_Fld_Haz_Ar layer 28 source polygons; effective panels have distinct dates",
         "vintage":"Frozen upstream Actions run 39987050225; per-panel effective dates not verified",
         "upstream_only":{"rows":34,"generalized_rows":4,"artifact_id":"12515934383"},
         "rights_disposition":"Public publisher facts/link only; exact spatial-asset reuse scope not evaluated.",
         "gate":"No national geometry, local effective-map or independently verified site link; not a flood finding."},
        {"id":"usfs-whp-2023-raster","publisher":"USDA Forest Service",
         "metadata":"https://research.fs.usda.gov/firelab/products/dataandtools/wildfire-hazard-potential-archived-products",
         "rights_reference":"https://research.fs.usda.gov/sites/default/files/2024-06/firelab-whp2023_cls_conus_metadata.pdf",
         "scope":"CONUS, Alaska and Hawaii; distinguish masks and no modeled data",
         "grain":"Continuous and classified 270 m modeled landscape rasters (different representations, not sites)",
         "vintage":"Version 2023, 4th edition, archive update July 17 2024; inputs largely 2020",
         "upstream_only":{"original_files":6,"archive_bytes":368424961,"archive_sha256":"7f10f1f8dd97551b8be1458fe0ec924df60b2cea7ece2d1af4c3c1166d1895ab"},
         "rights_disposition":"Public publisher citation/metadata only; upstream original-byte report not independently replayed here.",
         "gate":"Cell scale is not address precision, occupancy, event footprint or contemporary loss; no point query."},
        {"id":"usfs-whp-2023-geographic-summary","publisher":"USDA Forest Service",
         "metadata":"https://research.fs.usda.gov/firelab/products/dataandtools/wildfire-hazard-potential",
         "rights_reference":"https://research.fs.usda.gov/sites/default/files/2024-06/firelab-whp2023_cls_conus_metadata.pdf",
         "scope":"Published U.S. county/state/postal and management aggregates only",
         "grain":"Publisher geographic aggregate rows; distinct from source raster pixels",
         "vintage":"2023 modeled product; publisher summary bundle lineage, not an exposure observation date",
         "upstream_only":{"rows":35304,"archive_sha256":"1008b6d10c3635c6549dba3d1893381c2e6ed266c59b5fe8648cf5a6dea4b185"},
         "rights_disposition":"Public source facts only; no maps or spreadsheet contents republished.",
         "gate":"No postal/county/management roll-up may stand in for a property or company point."},
        {"id":"noaa-storm-events-staged-summary","publisher":"NOAA National Centers for Environmental Information and National Weather Service",
         "metadata":"https://www.ncei.noaa.gov/access/storm-events-database/faq",
         "rights_reference":"https://data.ngdc.noaa.gov/ngdcinfo/privacy.html",
         "scope":"USA and adjoining waters; pinned requested year partitions only",
         "grain":"Reported significant weather-event details; reference points are not hazard footprints",
         "vintage":"2023-2026 requested years from pinned upstream 2026-11-26 status; 2026 is not a complete-year assertion",
         "upstream_only":{"rows":noaa["records"],"source_editions":[p["source_edition"] for p in partitions],
                          "manifest_sha256":noaa["manifest_sha256"]},
         "rights_disposition":"Cite NOAA source terms; publisher/third-party event narratives and assets not assessed or rehosted.",
         "gate":"No event dataset was acquired in this lane, no proximity or loss query, no installed service assumed."},
    ]


def project(directory,pins):
    raw={}
    for local,(repo,commit,path) in FILES.items():
        b=(directory/local).read_bytes()
        require((pins[local]["repository"],pins[local]["commit"],pins[local]["path"],pins[local]["bytes"],pins[local]["sha256"])==
                (repo,commit,path,len(b),sha256(b).hexdigest()),"Changed pinned metadata: "+local)
        raw[local]=b
    roster=json.loads(raw["roster.json"])
    candidates={r["id"]:r for r in roster["facilities"]}
    require(len(candidates)==len(roster["facilities"])==roster["count"]==41 and
            set(candidates)=={f"STAGO-{i:03d}" for i in range(1,42)},"Changed frozen roster key set")
    require(sha256((ROOT/BASELINE).read_bytes()).hexdigest()==BASELINE_SHA,"Earlier roster evidence baseline changed")
    baseline=json.loads((ROOT/BASELINE).read_bytes())
    selected=baseline["frozenDiscovery"]
    require(selected["commit"]==ID and selected["sha256"]==pins["roster.json"]["sha256"],"Prior dispositions refer to a different roster")
    old={r["candidateId"]:r for r in baseline["candidateDispositions"]}
    require(old.keys()==candidates.keys() and all(r["inventoryCountry"]==candidates[k]["country"] for k,r in old.items()),
            "Prior dispositions and frozen inventory keys/roles differ")
    countries=Counter(r["country"] for r in candidates.values())
    require(len(countries)==20,"Changed inventory country partition")
    reviews=Counter(x["disposition"] for x in old.values())
    require(dict(reviews)==baseline["coverage"]["rosterDispositionCounts"],"Prior disposition summary mismatch")
    roster_scoped=[]
    observations={o["observationId"]:o for o in baseline["observations"]}
    for k,fei in US_ADMIN.items():
        expected="us-fda:fei:"+fei
        require(expected in old[k].get("observationRefs",[]) and
                observations[expected]["recordKey"]=={"namespace":"us-fda:fei","value":fei} and observations[expected]["addressCountryAsFiled"]=="US",
                "Prior US FDA filed-address control changed")
        roster_scoped.append({"candidate":k,"evidence_key":"FDA-FEI:"+fei,"geography_grain":"filed_address",
                              "country_observation":"US","evidence_date":observations[expected]["dateFields"]["memberPackagedOnUnzoned"],
                              "evidence_date_meaning":"FDA archive member packaging date (unzoned), not operating dates",
                              "exposure_status":scope_status("US","filed_address")})
    nrw_bytes=(ROOT/NRW).read_bytes()
    require(sha256(nrw_bytes).hexdigest()==NRW_SHA,"Existing mapped-address receipt changed")
    nrw=json.loads(nrw_bytes)
    require(nrw["scope"]["fda_observation"]["fei"]=="3003943960" and
            nrw["scope"]["business_address"]["country"]=="DE" and
            nrw["address_point"]["source_quality_code"]=="A","Existing mapped address role changed")
    roster_scoped.append({"candidate":"STAGO-006","evidence_key":"FDA-FEI:3003943960","geography_grain":"mapped_business_address",
                         "country_observation":"DE","evidence_date":nrw["address_point"]["alkis_secondary_data_revision_date"],
                         "evidence_date_meaning":"ALKIS secondary dataset revision, not point or occupancy date",
                         "exposure_status":scope_status("DE","mapped_business_address")})
    for k in ("STAGO-007","STAGO-009","STAGO-010","STAGO-027"):
        roster_scoped.append({"candidate":k,"geography_grain":"inventory_lead","inventory_country":candidates[k]["country"],
                              "exposure_status":scope_status(candidates[k]["country"],"inventory_lead")})
    ca,ie=(json.loads(raw[k]) for k in ("ca.json","ie.json"))
    require(ca["generated_at"]==CATALOGS["ca.json"]["generated_at"] and ca["summary"]["reported_years"]=={"2024":7715} and
            ie["generated_at"]==CATALOGS["ie.json"]["generated_at"] and ie["summary"]["repeated_profile_numbers"]==1 and
            ie["summary"]["repeated_guid_rows"]==0,"Catalogue vintage or profile-key warning changed")
    return {
        "schema":"tradeintelligence.facilitytest-metadata-eligibility.v1",
        "review_utc":"2026-12-02",
        "prior_tradeintelligence_commit":TI,
        "source_reference_pins":pins,
        "roster_snapshot":{"candidate_ids":sorted(candidates),"candidate_rows":len(candidates),"inventory_countries":len(countries),
                           "prior_dispositions":dict(sorted(reviews.items())),"prior_ledger":BASELINE,"prior_ledger_sha256":BASELINE_SHA,
                           "note":"Existing candidate dispositions, not a replacement for later evidence or a facility count."},
        "administrative_catalogue_screens":[token_screen(json.loads(raw[x]),m,candidates) for x,m in CATALOGS.items()],
        "hazard_context_source_metadata":hazard_sources(raw,json.loads(raw["noaa.json"])),
        "no_link_controls":roster_scoped,
        "new_confirmed_physical_sites":0,"new_operating_or_relationship_claims":0,"qualified_company_exposure_links":0,
        "hazard_queries_run":0,"candidate_exposure_values":None,
        "limits":["No current operating site, attribution, partner or relationship inferred from any record.",
                  "Upstream public artifacts and source provenance do not establish durable public endpoints or authorize any private access.",
                  "No new geometry, locations, event or hazard values, outcomes or policy conclusions; no exposure claims or runtime."],
    }


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--originals",type=Path,required=True)
    p.add_argument("--write",action="store_true")
    a=p.parse_args()
    pins=json.loads((HERE/"source-pins.json").read_bytes())
    payload=(json.dumps(project(a.originals,pins),ensure_ascii=False,indent=2)+"\n").encode()
    target=HERE/"receipt.json"
    if a.write:
        target.write_bytes(payload)
    else:
        require(target.read_bytes()==payload,"Eligibility receipt differs")
    print(f"{len(payload)} bytes SHA-256 {sha256(payload).hexdigest()}")
