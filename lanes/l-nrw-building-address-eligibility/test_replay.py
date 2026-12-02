"""Exact site-address, quality class and source-boundary gates."""
from collections import Counter
import json
import os
from pathlib import Path
import unittest
import replay

HERE=Path(__file__).resolve().parent


class PointGateTest(unittest.TestCase):
    def target(self):
        return ("N;DENW17HK0000Rpgl;A;05;Nordrhein-Westfalen;7;Detmold;66;Lippe;044;Lemgo;"
                "0000;;04374;Lehbrinksweg;59;;32;488839.640;5764645.735;2026-10-01").split(";")

    def test_exact_business_address_positive_reports_only_nrw_projected_point(self):
        p=replay.parse_address(self.target(),1247688)
        self.assertEqual((p["oid"],p["source_quality_code"],p["crs"]),("DENW17HK0000Rpgl","A","EPSG:25832"))
        self.assertEqual((p["source_easting"],p["source_northing"]),("488839.640","5764645.735"))
        self.assertIsNone(p["horizontal_accuracy_metres"])
        self.assertEqual(p["alkis_secondary_data_revision_date"],"2026-10-01")
        self.assertNotIn("alkis_object_revision_date",p)
        self.assertNotIn("latitude",p)
        self.assertNotIn("longitude",p)

    def test_excludes_same_road_wrong_number_or_suffix_and_other_locality(self):
        for index,value in [(9,"045"),(10,"Other name"),(14,"Other street"),(15,"999"),(16,"A")]:
            a=self.target();a[index]=value
            self.assertIsNone(replay.parse_address(a,1247688))

    def test_quality_parcel_wrong_zone_wrong_vintage_and_precision_fail_closed(self):
        for index,value in [(2,"B"),(2,"C"),(17,"33"),(20,"2026-11-01"),(18,"0.1")]:
            a=self.target();a[index]=value
            with self.assertRaises(ValueError):
                replay.parse_address(a,1247688)

    def test_ambiguous_address_and_unavailable_control_never_admitted(self):
        p=replay.parse_address(self.target(),1247688)
        controls=Counter(different_number_inside_building=43,different_number_parcel_only=14)
        with self.assertRaisesRegex(ValueError,"ambiguous"):
            replay.reconcile_points([p,p],controls)
        with self.assertRaisesRegex(ValueError,"controls changed"):
            replay.reconcile_points([p],Counter())
        with self.assertRaisesRegex(ValueError,"missing"):
            replay.reconcile_points([],controls)

    def test_in_repo_scope_and_receipt_keep_address_separate_from_operations_and_hazard(self):
        receipt=json.loads((HERE/"receipt.json").read_text())
        self.assertEqual(receipt["scope"],replay.known_scope(
            replay.ROOT/"public/data/release.json",replay.ROOT/"lanes/c-fda-identity/registration-identity-receipt.json"))
        self.assertEqual(receipt["counts"]["corroborated_address_candidates"],1)
        self.assertEqual(receipt["counts"]["verified_mapped_building_address_points"],1)
        self.assertEqual(receipt["counts"]["negative_controls"],
                         {"different_number_inside_building":43,"different_number_parcel_only":14})
        self.assertEqual(receipt["counts"]["operating_site_surveys_admitted"],0)
        self.assertEqual(receipt["counts"]["hazard_links_run"],0)
        self.assertEqual(receipt["limits"]["current_operation_or_occupancy"],"Not assessed")

    @unittest.skipUnless(os.getenv("NRW_ORIGINAL_ARCHIVE"),"official retained original required")
    def test_exact_archive_original_replay(self):
        p=replay.replay(Path(os.environ["NRW_ORIGINAL_ARCHIVE"]),
                         replay.ROOT/"public/data/release.json",replay.ROOT/"lanes/c-fda-identity/registration-identity-receipt.json")
        self.assertEqual(p,json.loads((HERE/"receipt.json").read_text()))


if __name__=="__main__":
    unittest.main()
