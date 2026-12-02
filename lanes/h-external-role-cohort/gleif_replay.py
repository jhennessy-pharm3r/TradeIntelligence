"""Project exact, public, CC0 entity and consolidation record metadata; never infer control."""
import argparse
from hashlib import sha256
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
CHILD = "549300Q55HMLLB080N20"
DIRECT = "549300WHOZQQ71Q7E952"
ULTIMATE = "5493005T3M7CD7XWE013"
API = "https://api.gleif.org/api/v1/lei-records/"
TERMS = "https://www.gleif.org/en/meta/lei-data-terms-of-use"
INPUTS = {
    "triolab": ("", "4705ef34d0fa95e42f0dc70629f4aad7b8621a6b60986883f42f3ec5f4ff09fa"),
    "direct-edge": ("/direct-parent-relationship","f482c4f258217d848bf58c61b69b16fcd86eabb332e1f81aefde195ae5d96c1b"),
    "ultimate-edge": ("/ultimate-parent-relationship","473623f857b5d7d5a4b094f82ed768a5cfd17ff8eb962395445c8b16d69cecdc"),
    "direct-parent": ("/direct-parent","cda5e791120c82d41cfd7c3a5b991e3091cc8da278b2025a8712ef8aebb479cc"),
    "ultimate-parent": ("/ultimate-parent","985aa0a655486b80626803f06aa3a69ff4b4c77b1f64cb5b90ec41360dc3fcd3"),
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def project_entity(record, key, legal_name, business_id):
    attributes = record["attributes"]
    entity, registration = attributes["entity"], attributes["registration"]
    require(record["id"] == attributes["lei"] == key and entity["legalName"]["name"] == legal_name
            and entity["registeredAs"] == business_id, "legal entity or local business identifier changed")
    return {"lei":key,"legalName":legal_name,"registeredAs":business_id,
            "registrationStatus":registration["status"],"entityStatus":entity["status"],
            "lastUpdateDate":registration["lastUpdateDate"],
            "identityCorroborationLevel":registration["corroborationLevel"]}


def project_edge(record, key, kind):
    attributes = record["attributes"]
    edge, registration = attributes["relationship"], attributes["registration"]
    require(edge["startNode"] == {"id":CHILD,"type":"LEI"} and edge["endNode"] == {"id":key,"type":"LEI"}
            and edge["type"] == kind,"consolidation edge or direction changed")
    periods = edge["periods"]
    require(len(periods) == 2 and {row["type"] for row in periods} == {"ACCOUNTING_PERIOD","RELATIONSHIP_PERIOD"},
            "unexpected period types")
    clean_periods = [{"type":r["type"],"startDate":r.get("startDate"),"endDate":r.get("endDate")} for r in periods]
    return {"recordId":record["id"],"childLei":CHILD,"parentLei":key,"type":kind,"reportedRelationshipStatus":edge["status"],
            "relationshipRegistrationStatus":registration["status"],"lastUpdateDate":registration["lastUpdateDate"],
            "corroborationLevel":registration["corroborationLevel"],"periods":clean_periods}


def replay(originals):
    source_records, raw_entities = [], {}
    for name,(suffix,digest) in INPUTS.items():
        raw = (originals / (name + ".json")).read_bytes()
        require(sha256(raw).hexdigest() == digest, "changed original: " + name)
        raw_entities[name] = json.loads(raw)["data"]
        source_records.append({"id":name,"url":API+CHILD+suffix,"bytes":len(raw),"sha256":digest})
    return {"publisher":"Global Legal Entity Identifier Foundation","rights":"CC0 1.0","rightsUrl":TERMS,
            "observedOn":"2026-12-02","sourceRecords":source_records,
            "entities":[project_entity(raw_entities["triolab"],CHILD,"Triolab Oy","0629706-0"),
                        project_entity(raw_entities["direct-parent"],DIRECT,"AddLife Development AB","556490-8373"),
                        project_entity(raw_entities["ultimate-parent"],ULTIMATE,"AddLife AB","556995-8126")],
            "relationships":[project_edge(raw_entities["direct-edge"],DIRECT,"IS_DIRECTLY_CONSOLIDATED_BY"),
                             project_edge(raw_entities["ultimate-edge"],ULTIMATE,"IS_ULTIMATELY_CONSOLIDATED_BY")],
            "limitations":["Consolidation is not shareholding percentage or a certified equity ownership chain.",
                           "A reported ACTIVE relationship with LAPSED registration is not refreshed affirmative evidence of a current relationship.",
                           "An accounting period is not a relationship period.",
                           "An open-ended period is not proof that the relationship holds at the commercial role date.",
                           "This source does not establish a Stago commercial role."]}


def main():
    cmd=argparse.ArgumentParser(description=__doc__)
    cmd.add_argument("--originals",type=Path,required=True)
    cmd.add_argument("--write",action="store_true")
    args=cmd.parse_args()
    output=replay(args.originals)
    path=HERE / "gleif-bounded-receipt.json"
    if args.write:
        path.write_text(json.dumps(output,indent=2)+"\n")
    else:
        require(json.loads(path.read_text()) == output,"GLEIF projection differs from recorded metadata")
    print(f'GLEIF originals: {len(output["sourceRecords"])}, legal entity records: {len(output["entities"])}, distinct consolidation records: {len(output["relationships"])}')


if __name__ == "__main__":
    main()
