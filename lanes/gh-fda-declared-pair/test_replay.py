import copy
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import replay


class DeclarationReplay(unittest.TestCase):
    def setUp(self):
        self.receipt = json.loads((replay.HERE/"receipt.json").read_text())
        self.reviewed = json.loads((replay.HERE.parent/"c-fda-identity"/"registration-identity-receipt.json").read_text())
        self.samples = {"registration": [], "manufacturer_report": [], "importer_report": []}
        for key, fei in (replay.MANUFACTURER,replay.IMPORTER):
            trusted = next(row for row in self.reviewed["projection"]["rows"] if row["fei"] == fei)
            row = {"REG_KEY": key, "FEI_NUMBER": fei, "REGISTRATION_NUMBER": trusted["registration_number"],
                   "ADDRESS_TYPE_ID": "F", "NAME": trusted["establishment_name_as_filed"], "ISO_COUNTRY_CODE":trusted["country"]}
            self.samples["registration"].append((trusted["logical_record_including_header"],row))
        self.samples["manufacturer_report"].append((9,{"IMPORTER_REG_KEY":"12815","ESTABLISHMENT_REG_KEY":"79431","KEY_VAL":replay.FILE_ID}))
        self.samples["importer_report"].append((10,{"IMP_MANU_ID":"3","REG_KEY":"12815","MANUFACTURER_REG_KEY":"79431","KEY_VAL":replay.FILE_ID}))
        self.sources = {r["kind"]:r for r in self.receipt["sources"]}

    def run_fixture(self):
        def consume(path, suffix, kind, visit):
            for number, row in self.samples[kind]:
                visit(row,number)
            return self.sources[kind]
        with patch.object(replay, "consume", consume):
            return replay.replay(None,"",self.receipt["discovery"],self.reviewed)

    def test_exact_report_pair_keeps_record_directions_and_never_infers_dates(self):
        observed = self.run_fixture()["observation"]
        self.assertEqual(observed["fda_file_id"],replay.FILE_ID)
        self.assertEqual([x["source_direction"] for x in observed["reports"]],list(replay.ROLE_HEADINGS))
        self.assertEqual(set(observed["manufacturer_as_filed"]), {"fei","registration_key","registration_number_as_filed",
            "establishment_name_as_filed","filed_address_country","address_type_as_filed","logical_record_including_header"})
        self.assertIsNone(observed["role_effective_start"])
        self.assertIsNone(observed["role_effective_end"])

    def test_swapped_or_unrelated_relationship_roles_cannot_match(self):
        self.samples["manufacturer_report"][0][1].update(IMPORTER_REG_KEY="79431",ESTABLISHMENT_REG_KEY="12815")
        with self.assertRaisesRegex(ValueError,"does not have both"):
            self.run_fixture()

    def test_one_direction_with_wrong_file_id_cannot_be_corroborated(self):
        self.samples["importer_report"][0][1]["KEY_VAL"]="111111"
        with self.assertRaisesRegex(ValueError,"does not have both"):
            self.run_fixture()

    def test_duplicate_fda_file_rows_and_wrong_member_vintage_fail(self):
        original = self.samples["manufacturer_report"][0]
        self.samples["manufacturer_report"].append((100, copy.deepcopy(original[1])))
        with self.assertRaisesRegex(ValueError,"duplicate selected FDA FILE ID"):
            self.run_fixture()
        self.samples["manufacturer_report"].pop()
        self.sources["importer_report"]["member_packaging_timestamp_unzoned"]=[2026,11,23,0,0,0]
        with self.assertRaisesRegex(ValueError,"Mixed/changed FDA archive packaging day"):
            self.run_fixture()

    def test_an_agent_alone_or_conflicting_registration_key_is_not_facility_identity(self):
        good = self.samples["registration"][0][1]
        good["ADDRESS_TYPE_ID"]="U"
        with self.assertRaisesRegex(ValueError,"Missing exact weekly facility address"):
            self.run_fixture()
        good["ADDRESS_TYPE_ID"]="F"
        good["FEI_NUMBER"]="3009022753"
        with self.assertRaisesRegex(ValueError,"Conflicting facility"):
            self.run_fixture()

    def test_altered_archive_and_unpinned_comparator_fail_closed(self):
        with TemporaryDirectory() as d:
            (Path(d)/"Registration.zip").write_bytes(b"unreviewed vintage")
            with self.assertRaisesRegex(ValueError,"Changed original FDA weekly archive"):
                replay.consume(Path(d),"","registration",lambda row, rec: self.fail("unreviewed content was parsed"))
        with self.assertRaisesRegex(ValueError,"Changed discovery pin"):
            replay.verified_discovery(b'{"records":[]}')
