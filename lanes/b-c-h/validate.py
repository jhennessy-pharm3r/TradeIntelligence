"""Offline validation for the curated B/C/H lane input; no network required."""
import hashlib
import json
import re
import sys
from collections import Counter
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

PATH = Path(__file__).with_name("observations.json")
ROW_TABLES = (
    "organizations", "organization_relationships", "organization_aliases", "facilities",
    "facility_identifiers", "facility_activities", "address_observations", "trading_relationships",
)
TABLES = ROW_TABLES + ("source_documents", "evidence_claims", "source_coverage")
STATUSES = {"directly_documented", "corroborated", "candidate", "conditional", "conflicting", "not_evaluated", "unknown"}
REFERENCES = {
    "organization_relationships": {"from_organization_id": "organizations", "to_organization_id": "organizations"},
    "organization_aliases": {"organization_id": "organizations"},
    "facilities": {"organization_id": "organizations"},
    "facility_identifiers": {"facility_id": "facilities"},
    "facility_activities": {"facility_id": "facilities"},
    "address_observations": {"organization_id": "organizations", "facility_id": "facilities"},
    "trading_relationships": {"actor_organization_id": "organizations", "counterparty_organization_id": "organizations", "facility_id": "facilities"},
}
OPTIONAL_LINKS = {("address_observations", "facility_id"), ("trading_relationships", "facility_id"),
                  ("trading_relationships", "counterparty_organization_id")}
ROLES = {"authorized_market_placement_or_registration", "regulatory_submitter", "declared_manufacturing_establishment",
         "declared_manufacturer", "reported_distributor", "declared_device_owner"}
HOSTS = {"www.stago-us.com", "www.stago-uk.com", "www.stago.com", "www.stago.fr", "www.accessdata.fda.gov",
         "annuaire-entreprises.data.gouv.fr", "www.sec.gov", "en.sd-innovation.fr", "vimda.moh.gov.vn"}


def is_partial_iso(value):
    if value is None:
        return True
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}(-\d{2}(-\d{2})?)?", value):
        return False
    try:
        date.fromisoformat(value + {4: "-01-01", 7: "-01", 10: ""}[len(value)])
    except ValueError:
        return False
    return True


def validate(data):
    errors = []
    if not isinstance(data, dict) or set(data) != set(TABLES) or not all(isinstance(v, list) for v in data.values()):
        return ["Missing, extra or invalid table"]
    if not all(isinstance(r, dict) for rs in data.values() for r in rs):
        return ["Every table row must be an object"]
    indexes = {t: {} for t in TABLES}
    for t, rows in data.items():
        for r in rows:
            i = r.get("id")
            if not isinstance(i, str) or not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", i):
                return [f"{t}: invalid ID"]
            if i in indexes[t]:
                errors.append(f"{t}: duplicate {i}")
            indexes[t][i] = r
            for key in ("valid_from", "valid_until", "transaction_date", "observed_on", "reviewed_on", "vintage"):
                if key in r and not is_partial_iso(r[key]):
                    errors.append(f"{i}: invalid {key}")
            a, b = r.get("valid_from"), r.get("valid_until")
            if isinstance(a, str) and isinstance(b, str) and a > b:
                errors.append(f"{i}: inverted date interval")
            if any(k in r for k in ("email", "phone", "contact_name", "private_notes")):
                errors.append(f"{i}: prohibited contact or private field")
    for doc in data["source_documents"]:
        url = doc.get("url")
        parsed = urlparse(url if isinstance(url, str) else "")
        if parsed.scheme != "https" or parsed.hostname not in HOSTS or parsed.username is not None or parsed.password is not None:
            errors.append(f"{doc['id']}: unsupported source URL")
        if doc.get("access") != "public" or doc.get("rights") != "link_and_facts_only":
            errors.append(f"{doc['id']}: fails public only gate")
    for claim in data["evidence_claims"]:
        t, i = claim.get("subject_table"), claim.get("subject_id")
        subject = indexes[t].get(i) if t in ROW_TABLES else None
        if subject is None or claim["id"] not in (subject.get("evidence_ids") or []):
            errors.append(f"{claim['id']}: invalid evidence subject")
        if claim.get("document_id") not in indexes["source_documents"]:
            errors.append(f"{claim['id']}: missing source document")
        if claim.get("status") not in STATUSES or not all(claim.get(k) for k in ("summary", "section", "limitation")):
            errors.append(f"{claim['id']}: incomplete evidence")
    for t in ROW_TABLES:
        for r in data[t]:
            i = r["id"]
            eids = r.get("evidence_ids")
            if not isinstance(eids, list) or not eids or any(
                not isinstance(e, str) or indexes["evidence_claims"].get(e, {}).get("subject_table") != t or
                indexes["evidence_claims"].get(e, {}).get("subject_id") != i for e in eids
            ):
                errors.append(f"{i}: missing/misbound evidence")
            for k, target in REFERENCES.get(t, {}).items():
                value = r.get(k)
                if (t, k) in OPTIONAL_LINKS and value is None:
                    continue
                if not isinstance(value, str) or value not in indexes[target]:
                    errors.append(f"{i}: invalid {k}")
            if t == "trading_relationships":
                if r.get("relationship_role") not in ROLES or r.get("is_transaction_evidence") is not False:
                    errors.append(f"{i}: unsupported commercial role or shipment assertion")
                ref = r.get("product_reference")
                if ref is not None and (not isinstance(ref, str) or not re.fullmatch(r"[0-9]{5}", ref)):
                    errors.append(f"{i}: product references must be exact five-digit strings")
                facility_id = r.get("facility_id")
                if facility_id and indexes["facilities"].get(facility_id, {}).get("organization_id") != r.get("actor_organization_id"):
                    errors.append(f"{i}: role assigned to another organization's physical address")
            if t == "facilities" and (r.get("coordinate_precision") != "not_geocoded" or
                                     r.get("latitude") is not None or r.get("longitude") is not None):
                errors.append(f"{i}: pilot has no geocoded records")
    ids = [(r.get("jurisdiction"), r.get("identifier_type"), r.get("value")) for r in data["facility_identifiers"]]
    for k, n in Counter(ids).items():
        if n > 1 or not isinstance(k[2], str) or not k[2].isdigit():
            errors.append(f"{k}: duplicate or invalid site identifier")
    return errors


if __name__ == "__main__":
    path = Path(sys.argv[1]) if len(sys.argv) == 2 else PATH
    raw = path.read_bytes()
    data = json.loads(raw)
    errors = validate(data)
    if errors:
        print("\n".join(errors), file=sys.stderr)
        sys.exit(1)
    print(json.dumps({"sha256": hashlib.sha256(raw).hexdigest(), "counts": {k: len(v) for k, v in data.items()},
                      "validation_errors": 0}, indent=2))
