import csv
import io
import unittest
from replay import FIELDS, OPAQUE_COLUMNS, project


def samples(overrides):
    columns=[*FIELDS.values(), *OPAQUE_COLUMNS, 'REFUSAL_DATE']
    s=io.StringIO(newline='')
    w=csv.DictWriter(s,fieldnames=columns)
    w.writeheader()
    for override in overrides:
        r=dict.fromkeys(columns,'')
        r.update(MFG_FIRM_FEI_NUM='3009022753', LGL_NAME='Fixture Firm', LINE1_ADRS='Example Street',
                 ISO_CNTRY_CODE='IE', REFUSAL_DATE='21-Apr-26', ENTRY_NUM='opaque-unpublished')
        r.update(override)
        w.writerow(r)
    s.seek(0)
    return csv.DictReader(s)


class HistoricalRefusalAddress(unittest.TestCase):
    def test_disjoint_exact_feis_and_no_name_fallback(self):
        count, projected=project(samples([{'MFG_FIRM_FEI_NUM':'3008386529'}, {}, {'MFG_FIRM_FEI_NUM':'03009022753'}]))
        self.assertEqual((count,len(projected)), (3,1))
        row=projected[0]
        self.assertEqual((row['manufacturer_fei'],row['refusal_date'],row['address_line_1_as_reported']),
                         ('3009022753','2026-04-21','Example Street'))
        self.assertEqual((row['data_record'],row['csv_physical_line_at_record_end']),(2,3))
        self.assertNotIn('opaque-unpublished',str(row))
        self.assertNotIn('ENTRY_NUM',row)

    def test_duplicate_line_fails_closed(self):
        with self.assertRaises(ValueError):
            project(samples([{},{}]))
