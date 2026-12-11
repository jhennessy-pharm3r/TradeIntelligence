import json
import unittest

from replay import DI, catalogue_row, labeler

US=' ExpertCor Routine\n01306 current row\n Laboratory Use Only\n ExpertCor DDI\n01307 another row'
GLOBAL=' ExpertCor Routine\n01494 current row\n Research Product\n ExpertCor DDI\n01307 another row'
RAW={'brandName':'ExpertCor Routine','companyName':'DSRV Inc','versionModelNumber':'01306','catalogNumber':None,
     'publicVersionDate':'2026-05-18T00:00:00.000Z',
     'identifiers':{'identifier':[{'deviceIdType':'Primary','deviceId':DI}]}}


class Boundaries(unittest.TestCase):
    def test_printed_reference_and_usage_are_edition_specific(self):
        self.assertEqual(catalogue_row(US,'01306','Laboratory Use Only','01494')['catalogueReference'],'01306')
        self.assertEqual(catalogue_row(GLOBAL,'01494','Research Product','01306')['catalogueReference'],'01494')
        with self.assertRaisesRegex(ValueError,'exact row'):
            catalogue_row(GLOBAL,'01306','Laboratory Use Only','01494')

    def test_ambiguous_edition_fails(self):
        with self.assertRaisesRegex(ValueError,'exact row'):
            catalogue_row(US+'\n01494 some other same-page row','01306','Laboratory Use Only','01494')

    def test_nlm_model_is_not_a_filled_catalogue_field_or_manufacturer(self):
        data=labeler(json.dumps({'gudid':{'device':RAW}}))
        self.assertEqual(data['modelAsFiled'],'01306')
        self.assertIsNone(data['catalogueFieldAsFiled'])
        self.assertEqual(data['labelerAsFiled'],'DSRV Inc')
        self.assertNotIn('manufacturer',data)
        with self.assertRaisesRegex(ValueError,'blank catalogue'):
            labeler(json.dumps({'gudid':{'device':RAW|{'catalogNumber':'01306'}}}))
