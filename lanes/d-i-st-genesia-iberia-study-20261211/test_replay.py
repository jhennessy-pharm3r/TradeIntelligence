import json
import tempfile
from pathlib import Path
import unittest

from replay import NCT, PINS, registry, replay, study_sites

METHODS = ('conducted at nine Spanish [' + ', '.join(f'Center {i} (City {i})' for i in range(9))
           + '], and three Portuguese (A, B, and C) centers')
REG = {'hasResults': False, 'protocolSection': {
    'identificationModule': {'nctId': NCT, 'orgStudyIdInfo': {'id': 'RNI 2021 LEBRETON 3 (EVIGE)'},
                             'briefTitle': 'Evaluation of the ST Genesia System'},
    'statusModule': {'overallStatus': 'COMPLETED', 'completionDateStruct': {'date': '2023-11-10', 'type': 'ACTUAL'}},
    'designModule': {'studyType': 'OBSERVATIONAL'},
    'contactsLocationsModule': {'locations': [{'facility': 'Hospital', 'city': 'City', 'country': 'France'}]},
}}


class Boundaries(unittest.TestCase):
    def test_admit_only_explicit_methods_centers(self):
        s = study_sites(METHODS + ' Author affiliations: Not a study center')
        self.assertEqual([sum(x['country'] == c for x in s) for c in ['ES','PT']], [9,3])
        self.assertNotIn('Not a study center', [x['centerAsNamed'] for x in s])

    def test_same_center_cannot_be_counted_twice(self):
        with self.assertRaisesRegex(ValueError, 'duplicate'):
            study_sites(METHODS.replace('Center 2 (City 2)', 'Center 1 (City 2)'))

    def test_registry_metadata_is_separate_from_article_and_results(self):
        self.assertFalse(registry(json.dumps(REG))['hasResultsAsFiled'])
        self.assertEqual(len(registry(json.dumps(REG))['listedSites']), 1)
        with self.assertRaisesRegex(ValueError, 'separate registry'):
            registry(json.dumps(REG).replace(NCT, 'NCT00000000'))

    def test_drift_fails_closed(self):
        with tempfile.TemporaryDirectory() as d:
            for n in PINS:
                (Path(d) / n).write_text('not original')
            with self.assertRaisesRegex(ValueError, 'requalify'):
                replay(Path(d))
