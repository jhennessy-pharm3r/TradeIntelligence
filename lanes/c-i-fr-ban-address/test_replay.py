from decimal import Decimal
import json
import os
from pathlib import Path
import unittest

from replay import archive_join, check_point, civic, ELIGIBLE, exact_sirene, FIELDS, HELD, HERE, REJECTED, replay


def fixture(**changes):
    row={name:'' for name in FIELDS}
    row.update(uid_adresse=' @a:00000000-0000-4000-8000-000000000001 @v:00000000-0000-4000-8000-000000000002 @c:00000000-0000-4000-8000-000000000003',
               cle_interop='92004_9999_00003',commune_insee='92004',commune_nom='Asnières-sur-Seine',
               voie_nom='Allée Thérésa',numero='3',position='entrée',certification_commune='1',source='commune',
               x='650001',y='6868001',long='2.310001',lat='48.910001',date_der_maj='2024-01-01')
    row.update(changes)
    return row


positive=ELIGIBLE['30515140900136']
def nominal(x,y): return Decimal('2.310001'),Decimal('48.910001')


class ReplayTests(unittest.TestCase):
    def test_exact_civic_and_same_number_suffix_controls(self):
        candidates,streets,suffixes,total=archive_join(
            [fixture(),fixture(suffixe='b'),fixture(commune_insee='93001'),fixture(numero='103'),
             fixture(voie_nom='Allée Thérèsa bis')],{'t':positive})
        self.assertEqual((streets['t'],suffixes['t'],total),(3,1,5))
        self.assertEqual(len(candidates['t']),1)
        self.assertEqual(check_point(candidates['t'],positive,'2026-12-02',nominal)['positionType'],'entrée')
        self.assertEqual(civic(positive)[2],'allee theresa')

    def test_missing_and_duplicate_exact_rows_do_not_fall_back(self):
        for payload in [[],[fixture(suffixe='b')],[fixture(),fixture()]]:
            opt,*_=archive_join(payload,{'t':positive})
            with self.assertRaisesRegex(ValueError,'Missing or ambiguous'):
                check_point(opt['t'],positive,'2026-12-02',nominal)

    def test_only_certified_entrance_with_exact_scope(self):
        for fields in [dict(position='segment'),dict(certification_commune='0'),dict(source='cadastre'),
                       dict(lieudit_complement_nom='Wrong site'),dict(cle_interop='92005_9999_00003'),
                       dict(date_der_maj='2026-12-04')]:
            with self.assertRaises(ValueError):
                check_point([(2,fixture(**fields))],positive,'2026-12-02',nominal)

    def test_coordinate_axis_and_outside_tolerance_fail(self):
        for fields in [dict(x='6868001',y='650001'),dict(long='48.91',lat='2.31'),
                       dict(long='2.4'),dict(lat='NaN')]:
            with self.assertRaises(ValueError):
                check_point([(2,fixture(**fields))],positive,'2026-12-02',nominal)

    def test_wrong_or_nonpublic_corporate_registry_key_fails(self):
        for key,flag in [('private','P'),('distinct','O'),('30515140900136','P')]:
            payload={'results':[{'siren':'305151409','nom_complet':'DIAGNOSTICA STAGO','matching_etablissements':[
                {'siret':key,'statut_diffusion_etablissement':flag}]}]}
            with self.assertRaises(ValueError):
                exact_sirene(json.dumps(payload).encode(),'30515140900136')

    def test_only_two_positive_coordinates_project(self):
        receipt=json.loads((HERE/'receipt.json').read_bytes())
        self.assertEqual(receipt['counts']['scopedSourceAnchorsReviewed'],10)
        self.assertEqual(set(r['anchor']['id'] for r in receipt['observations']),set(ELIGIBLE))
        self.assertEqual(set(r['id'] for r in receipt['held']),set(HELD))
        self.assertEqual(set(r['id'] for r in receipt['notAdmitted']),set(REJECTED))
        self.assertTrue(all(set(r)=={'id','reason','coordinateStatus'} for r in receipt['held']+receipt['notAdmitted']))
        self.assertTrue(all(r['banAddress']['measuredPositionalAccuracyM'] is None for r in receipt['observations']))
        self.assertTrue(all('cad_parcelles' not in r['banAddress'] and 'uid_adresse' not in r['banAddress']
                            for r in receipt['observations']))

    @unittest.skipUnless(os.getenv('BAN_FR_ORIGINALS'),'optional full original archive replay')
    def test_full_offline_approved_inputs(self):
        self.assertEqual(replay(Path(os.environ['BAN_FR_ORIGINALS'])),
                         json.loads((HERE/'receipt.json').read_bytes()))


if __name__=='__main__': unittest.main()
