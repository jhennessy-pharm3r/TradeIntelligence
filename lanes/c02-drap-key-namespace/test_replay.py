import copy
import unittest

from replay import ROW_FIELDS, UPSTREAM_PATH, extract, pin_json, project


def example():
    rows = [
        dict.fromkeys(ROW_FIELDS) | {'role': 'declared_manufacturing_site', 'jurisdiction': 'Pakistan',
                                     'reference_number': f'SYNTHETIC-{n}', 'facility_id': 'STAGO-999'}
        for n in range(22)
    ]
    roster = {'candidateDispositions': [{'candidateId': 'STAGO-999'}]}
    return rows, roster, *(pin_json(key) for key in ('drap', 'secp'))


class NamespaceTests(unittest.TestCase):
    def test_bounded_output_is_only_counts_and_holds(self):
        got = project(*example())
        self.assertEqual(got['boundedUpstreamDecisionReferences'], 22)
        self.assertEqual(got['internalRosterTokens'], 1)
        self.assertEqual(got['nativeFacilityRegistryKeysInUpstreamProjection'], 0)
        self.assertEqual(got['newQualifiedRegistryJoins'], 0)
        self.assertEqual(len(got['holdCodes']), 2)
        self.assertNotIn('SYNTHETIC', str(got))
        self.assertNotIn('STAGO-', str(got))
        self.assertNotIn('ELI-', str(got))

    def test_duplicate_reference_not_counted_as_distinct(self):
        rows, *controls = example()
        rows[1]['reference_number'] = rows[0]['reference_number']
        with self.assertRaisesRegex(ValueError, 'Decision reference cohort'):
            project(rows, *controls)

    def test_foreign_role_key_cannot_replace_internal_token(self):
        rows, *controls = example()
        got = copy.deepcopy(rows)
        for row in got:
            row['facility_id'] = 'ELI-99999'
        with self.assertRaisesRegex(ValueError, 'internal roster token'):
            project(got, *controls)

    def test_new_apparent_identity_field_requires_review(self):
        rows, *controls = example()
        rows[0]['fei'] = 'SYNTHETIC-NEW-FIELD'
        with self.assertRaisesRegex(ValueError, 'projection schema'):
            project(rows, *controls)

    def test_changed_blob_is_not_parsed_or_comparable(self):
        with self.assertRaisesRegex(ValueError, 'Changed upstream Git blob'):
            extract(b'{}', pin_json('inventory'))

    def test_missing_source_approval_fails_closed(self):
        inventory = pin_json('inventory')
        for entry in inventory['paths']:
            if entry['path'] == UPSTREAM_PATH:
                entry['upstreamPublicAllowlist'] = False
        with self.assertRaisesRegex(ValueError, 'Lost exact approved manifest'):
            extract(b'{}', inventory)

    def test_crosswalk_claim_fails_closed(self):
        rows, roster, drap, secp = example()
        secp['projection']['bounded_link']['entity_link_to_drap_role_resolved'] = True
        with self.assertRaisesRegex(ValueError, 'administrative relation changed'):
            project(rows, roster, drap, secp)
