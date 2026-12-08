import unittest
from replay import screen,code_text


def rows(*data):
    return iter([['HS6-SH6','COMPANY-ENTREPRISE','CITY-VILLE','PROVINCE_ENG','DATA_YEAR-ANNÉE_DES_DONNÉES','COUNTRY'],*data])


record=('902790','STAGO CANADA LTD./STAGO CANADA LTEE','Mississauga','Ontario',2021,'France (incl. Monaco, French Antilles)')


class ScreenTests(unittest.TestCase):
    def test_record_keeps_origin_bucket_and_original_locator(self):
        p=screen(rows(('902790','WESTAGON CORP.','Ottawa','Ontario',2021,''),record),2021,'HS6 by reported origin')
        self.assertEqual(p['rowsScanned'],2)
        self.assertEqual(len(p['matches']),1)
        self.assertEqual(p['matches'][0]['row'],3)
        self.assertEqual(p['matches'][0]['reportedOriginBucket'],record[-1])

    def test_national_does_not_claim_origin(self):
        p=screen(rows(record),2021,'HS6')
        self.assertNotIn('reportedOriginBucket',p['matches'][0])

    def test_filename_year_and_duplicate_evidence_guards(self):
        with self.assertRaisesRegex(ValueError,'year disagreement'):
            screen(rows(record),2022,'HS6')
        with self.assertRaisesRegex(ValueError,'duplicate target'):
            screen(rows(record,record),2021,'HS6 by reported origin')

    def test_new_discovery_name_is_not_auto_admitted(self):
        with self.assertRaisesRegex(ValueError,'different discovery token match'):
            screen(rows(('902790','UNRESOLVED TCOAG PARTNER','Mississauga','Ontario',2021,'France')),
                   2021,'HS6 by reported origin')

    def test_hs_grain_and_padding(self):
        self.assertEqual(code_text(10121.0,6),'010121')
        self.assertEqual(code_text('9027900000',10),'9027900000')
        with self.assertRaisesRegex(ValueError,'invalid HS code'):
            code_text('9027900000',6)
