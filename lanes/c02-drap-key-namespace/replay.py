#!/usr/bin/env python3
"""Check whether one pinned upstream DRAP projection supplies a registry join."""
from hashlib import sha1, sha256
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
UPSTREAM_PATH = 'data/regulated/stago_regulatory_site_evidence.json'
UPSTREAM_PIN = 'd9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf'
PINS = {
    'inventory': ('docs/parity/importdemo-full-migration-inventory.json', 'c4caf5dfcaea1dbc8b52016a97c34bb3bb385141477168386086031c34849034'),
    'roster': ('lanes/b-c-h-organization-eligibility/ledger.json', 'edb4f614b92b1af2381e5e04476019a1b3b32757d3c16ff5b5abaa2b1463a0ad'),
    'drap': ('lanes/b-c-h-j-drap-role/receipt.json', '3fa1bc9e89f65065bf60b51de5a159ff16d5505f585d4c03bb4b38cb324904c0'),
    'secp': ('lanes/b-h-pakistan-cuin/receipt.json', '2ac561d6eb12e2bd4406ce0efb7ed7de2d8b800ab616381d20bb95bb143372a5'),
}
# Guard the observed schema, without selecting the values of excluded fields.
ROW_FIELDS = set(('authority decision_condition decision_date decision_status declared_site_address '
                  'evidence_status facility_country facility_id id jurisdiction legal_manufacturer '
                  'limitations product_name reference_number role source_pdf_page source_sha256 '
                  'source_url source_validation').split())


def require(truth, message):
    if not truth:
        raise ValueError(message)


def pin_json(kind):
    path, digest = PINS[kind]
    blob = (ROOT / path).read_bytes()
    require(sha256(blob).hexdigest() == digest, 'Changed review pin: ' + kind)
    return json.loads(blob)


def extract(raw, inventory):
    entries = [r for r in inventory['paths'] if r['path'] == UPSTREAM_PATH]
    require(len(entries) == 1 and entries[0]['upstreamPublicAllowlist'] is True, 'Lost exact approved manifest')
    git_hash = sha1(f'blob {len(raw)}\0'.encode() + raw, usedforsecurity=False).hexdigest()
    require(len(raw) == entries[0]['bytes'] and git_hash == entries[0]['gitBlob'], 'Changed upstream Git blob')
    return json.loads(raw)['records']


def project(rows, roster, drap, secp):
    require(all(set(row) == ROW_FIELDS for row in rows), 'Changed regulator site projection schema')
    require(all(r['role'] == 'declared_manufacturing_site' and r['jurisdiction'] == 'Pakistan' for r in rows),
            'Unexpected source role or jurisdiction')
    refs = {r['reference_number'] for r in rows}
    require(len(refs) == len(rows) == 22 and all(isinstance(r, str) and r for r in refs),
            'Decision reference cohort changed')
    tokens = {r['facility_id'] for r in rows}
    require(len(tokens) == 1 and all(re.fullmatch(r'STAGO-[0-9]{3}', token) for token in tokens),
            'Expected only the single internal roster token')
    candidate_matches = [item for item in roster['candidateDispositions'] if item['candidateId'] in tokens]
    require(len(candidate_matches) == 1, 'Unrecognized or ambiguous internal roster token')

    vetted = drap['observations']
    role_keys = {row['reported_establishment_key'] for row in vetted}
    meetings = {row['meeting_date'] for row in vetted}
    require(len(vetted) == 3 and len(meetings) == 2 and len(role_keys) == 1
            and all(re.fullmatch(r'ELI-[0-9]{5}', key) for key in role_keys),
            'Existing source-qualified importer scope changed')
    require(all(row['site_country_as_reported'] is None for row in vetted),
            'Site jurisdiction boundary changed')
    archive_key = secp['projection']['registry_archive']['cuin_as_shown']
    compared_key = secp['projection']['bounded_link']['comparison_key']
    require(re.fullmatch(r'[0-9]+', archive_key) and re.fullmatch(r'[0-9]{7}', compared_key)
            and archive_key.zfill(7) == compared_key, 'Existing SECP namespace changed')
    require(drap['verified_external_partners_added'] == 0
            and secp['projection']['bounded_link']['entity_link_to_drap_role_resolved'] is False
            and secp['projection']['bounded_link']['verified_external_partners_added'] == 0,
            'Existing administrative relation changed; obtain a distinct review')
    return {
        'boundedUpstreamDecisionReferences': len(refs),
        'internalRosterTokens': len(tokens),
        'nativeFacilityRegistryKeysInUpstreamProjection': 0,
        'existingDrapRoleRowsNotRecounted': len(vetted),
        'existingDrapMeetingDates': len(meetings),
        'existingDrapImporterRoleKeys': len(role_keys),
        'existingSeparateSecpIdentityLead': 1,
        'newQualifiedRegistryJoins': 0,
        'holdCodes': ['internal_roster_token_only', 'drap_role_key_not_secp_cuin'],
    }


def main(checkout):
    # Read local Git objects only. No fetch or checkout mutation.
    raw = subprocess.check_output(['git', '-C', checkout, 'show', UPSTREAM_PIN + ':' + UPSTREAM_PATH])
    result = project(extract(raw, pin_json('inventory')), pin_json('roster'), pin_json('drap'), pin_json('secp'))
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit('usage: replay.py PATH_TO_EXISTING_IMPORTDEMO_OBJECT_STORE')
    main(sys.argv[1])
