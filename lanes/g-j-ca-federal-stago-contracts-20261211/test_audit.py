import csv
from pathlib import Path
import tempfile
import unittest

from audit import FIELDS, csv_records, source
from capture import url_allowed

class ReplayBoundaries(unittest.TestCase):
    def test_only_exact_supplier_legal_names_pass(self):
        with tempfile.TemporaryDirectory() as temp:
            file=Path(temp)/'fixture.csv'
            keys=('title','baseContract','amendment','supplier')
            name='supplierStandardizedName-nomNormaliseFournisseur-eng'
            with file.open('w',encoding='utf-8',newline='') as f:
                writer=csv.writer(f)
                writer.writerow([*(FIELDS[k] for k in keys),name])
                writer.writerow(['one','A','001','STAGO CANADA LTD./STAGO CANADA LTÉE',''])
                writer.writerow(['false','B','000','Tractor Stago Limited',''])
                writer.writerow(['conflict','C','001','Third party','Stago Canada Ltd'])
                writer.writerow(['missing','D','','Stago Canada Ltd',''])
                writer.writerow(['not a supplier','E','001','Other Ltd',''])
            r=csv_records(file)
            self.assertEqual(r['dataRows'],5)
            self.assertEqual([(x['baseContract'],x['amendment']) for x in r['records']],[('A','001')])
            self.assertEqual([x['reason'] for x in r['held']],[
                'no-exact-Stago-Canada-supplier-name','named-English-legal-supplier-conflict',
                'missing-contract-or-revision-key'])
    def test_source_requires_identical_captures(self):
        with tempfile.TemporaryDirectory() as temp:
            d=Path(temp)
            (d/'x.a.data').write_text('abc')
            (d/'x.b.data').write_text('abd')
            with self.assertRaisesRegex(ValueError,'nonmatching'):
                source(d,'x','data','https://canadabuys.canada.ca/record')
    def test_publisher_allowlist(self):
        self.assertTrue(url_allowed('https://canadabuys.canada.ca/opendata/'))
        self.assertFalse(url_allowed('https://canadabuys.canada.ca.example.org/'))
        self.assertFalse(url_allowed('https://canadabuys.canada.ca@unrelated.example/'))

if __name__ == '__main__':
    unittest.main()
