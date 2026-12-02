"""Replay the exact opened NRW building-address snapshot, not a site/hazard model."""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re
from zipfile import ZipFile

URL="https://www.opengeodata.nrw.de/produkte/geobasis/lk/akt/gebref_txt/gebref_EPSG25832_ASCII.zip"
CATALOGUE=URL.rsplit("/",1)[0]+"/"
SCHEMA_URL="https://www.bezreg-koeln.nrw.de/system/files/media/document/file/geobasis_lk_hist_dfb_gebref_ab_2025.pdf"
LICENCE_URL="https://www.govdata.de/dl-de/zero-2-0"
SHA="ff62bfc23a798f67a2371fa241ceec716a2275297a2706f88e94912a28043fce"
SIZE=90258596
ROW_SHA="32abb24657dc47bed7cafcdbed0ad269443aaf35fdffce19130845247a88499c"
COUNT_SHA="63a12ef1a2bca1dce32b99b8169793c5c62b24263862ab165c900fbd1229a804"
RELEASE_SHA="ac39e06fb10e47ce14a5e444659dcc628f0b8eaf7f5fbfc928a5ae39bda4a644"
FDA_RECEIPT_SHA="4cfc1199efdb4e17220d8900397e969ce69adbf0396e25ce0708335af740ccfd"
ADDRESS=("05","7","66","044","Lemgo","04374","Lehbrinksweg","59","")
KEY="DENW17HK0000Rpgl"
CONTROL_PINS={
    "c2bf5021ef484c3935a81dc548568aea0223517d37361d2752680f30f0331b42":("A","different_number_inside_building"),
    "6f071a30bab0c54f5bf56b6bff9d949ed1a599e2730bcce8fa69bab3d257d7e2":("B","different_number_parcel_only")
}
FDA_FEI="3003943960"
COMPANY_SOURCE="https://www.stago.com/stago-group/stago-worldwide/research-development-centers/"
ROOT=Path(__file__).resolve().parents[2]


def require(predicate,message):
    if not predicate:
        raise ValueError(message)


def archive_stamp(info):
    return list(info.date_time)


def check_archive(path):
    require(path.stat().st_size==SIZE,"unexpected archive size")
    h=sha256()
    with path.open("rb") as src:
        for b in iter(lambda:src.read(1048576),b""):
            h.update(b)
    require(h.hexdigest()==SHA,"unexpected archive digest")


def known_scope(release_path,fda_path):
    raw=release_path.read_bytes()
    require(sha256(raw).hexdigest()==RELEASE_SHA,"canonical scope snapshot changed")
    release=json.loads(raw)
    company_sites=[c for c in release["claims"] if c["topic"]=="organization" and
                   c["jurisdiction"]=="DE" and c["grain"]=="Company-reported site"]
    require(len(company_sites)==1,"known Germany company-reported site universe changed")
    c=company_sites[0]
    sources=[s for s in release["sources"] if s["id"]==c["sourceId"]]
    require(c["id"]=="stago-lemgo-site" and c["locator"]=="Tcoag Deutschland GmbH" and
            "Lehbrinksweg 59, 32657 Lemgo, Germany" in c["finding"] and len(sources)==1 and
            sources[0]["url"]==COMPANY_SOURCE and sources[0]["rights"]=="link-only",
            "company-reported address or source scope changed")
    raw=fda_path.read_bytes()
    require(sha256(raw).hexdigest()==FDA_RECEIPT_SHA,"FDA scope snapshot changed")
    fda=json.loads(raw)
    filed=[r for r in fda["projection"]["rows"] if r["address_type_as_filed"]=="F"]
    germany=[r for r in filed if r["country"]=="DE"]
    require(len(filed)==7 and len(germany)==1,"FDA Germany facility-address universe changed")
    r=germany[0]; src=fda["primary"]
    require(r["fei"]==FDA_FEI and r["registration_key"]=="117876" and
            r["establishment_name_as_filed"].casefold()=="tcoag deutschland gmbh" and
            r["address_line_1"].rstrip(", ").casefold()=="lehbrinksweg 59" and not r["address_line_2"] and
            r["locality_as_filed"].casefold()=="lemgo north rhine-westphalia" and
            r["postal_code_as_filed"]=="32657" and r["logical_record_including_header"]==1413 and
            src["member"]=="Registration.txt","filed facility observation changed")
    return {
        "germany_company_reported_sites_checked":len(company_sites),
        "fda_f_address_rows_checked":len(filed),"germany_f_address_rows_checked":len(germany),
        "unique_corroborated_nrw_business_address_targets":1,
        "company_observation":{"claim_id":c["id"],"source_url":sources[0]["url"],
            "as_filed_locator":c["locator"],"observed_on":sources[0]["retrievedAt"],"rights":"link-only",
            "canonical_release_sha256":RELEASE_SHA},
        "fda_observation":{"fei":r["fei"],"registration_key":r["registration_key"],"address_type":"F",
            "source_url":src["url"],"member":src["member"],"logical_record_including_header":1413,
            "archive_sha256":src["sha256"],"projected_receipt_sha256":FDA_RECEIPT_SHA},
        "business_address":{"municipality":"Lemgo","street":"Lehbrinksweg","house_number":"59",
                            "postal_code_in_company_and_fda_only":"32657","country":"DE"}
    }


def parse_address(fields,record,*,expected_address=ADDRESS,expected_oid=KEY,expected_revision='2026-10-01'):
    require(len(fields)==21,"changed address record format")
    a=(fields[3],fields[5],fields[7],fields[9],fields[10],fields[13],fields[14],fields[15],fields[16])
    if a!=expected_address:
        return None
    require(fields[1]==expected_oid and fields[2]=="A" and fields[17]=="32","ineligible or changed exact address point")
    require(re.fullmatch(r"[1-8][0-9]{5}\.[0-9]{3}",fields[18]) and
            re.fullmatch(r"[0-9]{7}\.[0-9]{3}",fields[19]) and
            fields[20]==expected_revision,"changed coordinate encoding/vintage")
    return {"oid":fields[1],"logical_data_record_no_header":record,"municipality_code":"".join(fields[i] for i in (3,5,7,9)),
            "street_key":fields[13],"source_quality_code":"A",
            "placement_class":"official house-number point within the mapped building geometry",
            "alkis_secondary_data_revision_date":fields[20],"crs":"EPSG:25832","datum":"ETRS89",
            "projected_grid":"UTM zone 32N","coordinate_units":"metres",
            "source_easting":fields[18],"source_northing":fields[19],
            "encoded_decimal_places":3,"horizontal_accuracy_metres":None,
            "coordinate_precision_note":"Decimal encoding is not measured accuracy. The source gives a placement class, not a surveyed facility point."}


def sample_member(stream):
    member_hash=sha256()
    matches=[]; controls=Counter(); lemgo_count=0; count=0
    key=(b"05",b"7",b"66",b"044",b"Lemgo")
    for count,line in enumerate(stream,1):
        member_hash.update(line)
        f=line.rstrip(b"\r\n").split(b";",15)
        if len(f)<=10 or (f[3],f[5],f[7],f[9],f[10])!=key:
            continue
        lemgo_count+=1
        if len(f)<16 or f[13]!=b"04374" or f[14]!=b"Lehbrinksweg":
            continue
        fields=line.decode("utf-8").rstrip("\r\n").split(";")
        if fields[15]=="59":
            match=parse_address(fields,count)
            if match is not None:matches.append(match)
        else:
            pinned=CONTROL_PINS.get(sha256(line).hexdigest())
            if pinned:
                require(fields[15]!=ADDRESS[7] and fields[16]=="" and fields[2]==pinned[0],
                        "control must be a different house number with the pinned quality class")
                # No neighboring address, identifier or coordinate is emitted.
                controls[pinned[1]]+=1
    return count,lemgo_count,member_hash.hexdigest(),matches,controls


def reconcile_points(matches,controls):
    require(len(matches)==1 and matches[0]["logical_data_record_no_header"]==1247688,
            "missing, ambiguous or wrong exact address record")
    require(controls=={"different_number_inside_building":1,"different_number_parcel_only":1},
            "negative placement or neighboring-address controls changed")
    return matches[0]


def replay(archive_path,release_path,fda_receipt):
    scope=known_scope(release_path,fda_receipt)
    check_archive(archive_path)
    with ZipFile(archive_path) as z:
        require(z.namelist()==["gebref.txt","gebref_anzahl.txt"],"unexpected archive members")
        rec=z.getinfo("gebref.txt"); counts=z.getinfo("gebref_anzahl.txt")
        require(rec.file_size==685547383 and counts.file_size==27326,"unexpected member sizes")
        with z.open(rec) as b:
            count,lemgo,sh,matches,controls=sample_member(b)
        c=z.read(counts)
        require(sha256(c).hexdigest()==COUNT_SHA,"unexpected municipality count member")
        row=next((v for v in c.decode("utf-8-sig").splitlines()
                  if v.startswith("05;Nordrhein-Westfalen;7;Detmold;66;Lippe;044;Lemgo;")),None)
        require(row is not None and int(row.rsplit(";",1)[1])==lemgo==12229 and
                count==4513544 and sh==ROW_SHA,"member or published Lemgo count changed")
        point=reconcile_points(matches,controls)
        members=[{"name":r.filename,"bytes":r.file_size,"sha256":h,"crc32":f"{r.CRC:08x}",
                   "zip_member_timestamp_unzoned":archive_stamp(r)} for r,h in [(rec,ROW_SHA),(counts,COUNT_SHA)]]
    return {"schema":"tradeintelligence.nrw-building-address-eligibility.v1",
        "source":{"publisher":"Bezirksregierung Köln, Geobasis NRW","archive_url":URL,
            "catalogue_url":CATALOGUE,"data_format_url":SCHEMA_URL,"licence":"Datenlizenz Deutschland - Zero - Version 2.0",
            "licence_url":LICENCE_URL,"archive_sha256":SHA,"archive_bytes":SIZE,
            "archive_http_last_modified":"2026-10-15T13:26:21Z","author_capture_date_utc":"2026-12-02",
            "author_capture_method":"Two ordinary public HTTP 200 responses with identical complete archive SHA-256",
            "members":members},
        "scope":scope,
        "counts":{"state_building_address_records_screened":count,"lemgo_building_address_records_screened":lemgo,
            "corroborated_address_candidates":1,"verified_mapped_building_address_points":1,
            "negative_controls":dict(sorted(controls.items())),"operating_site_surveys_admitted":0,
            "hazard_links_run":0},
        "address_point":point,
        "limits":{"point_grain":"public mapped building address, not a parcel-only placement or verified operating footprint",
            "postal_code":"Not present in the NRW coordinate record. Exact normalization uses municipality, street and house number.",
            "operating_site_extent":"Not assessed",
            "secondary_source_date":"Source field for last revision of the ALKIS secondary dataset used to derive the building references; not an individual point, building, company, or use date.",
            "current_operation_or_occupancy":"Not assessed",
            "wgs84_transformation":"Not performed",
            "hazard_or_loss":"Unknown; not evaluated"}}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--archive",type=Path,required=True)
    p.add_argument("--release",type=Path,default=ROOT/"public/data/release.json")
    p.add_argument("--fda-receipt",type=Path,default=ROOT/"lanes/c-fda-identity/registration-identity-receipt.json")
    p.add_argument("--check",type=Path)
    args=p.parse_args()
    report=replay(args.archive,args.release,args.fda_receipt)
    if args.check:
        require(json.loads(args.check.read_text())==report,"receipt is not exact replay")
    print(json.dumps(report,ensure_ascii=False,indent=2))


if __name__=="__main__":
    main()
