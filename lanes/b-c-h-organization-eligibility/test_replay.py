import copy
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

import replay


class EligibilityTests(unittest.TestCase):
    def test_duplicate_json_keys_rejected(self):
        with self.assertRaisesRegex(ValueError, "duplicate"):
            replay.decode(b'{"siren":"first","siren":"last"}')

    def test_pin_drift_rejected(self):
        with tempfile.TemporaryDirectory() as dir:
            p=Path(dir)/"drift.json"
            p.write_bytes(b"{}")
            with self.assertRaisesRegex(ValueError, "unreviewed bytes"):
                replay.checked_raw(p, replay.BASE["fda"][1], "FDA prior receipt")
        with self.assertRaisesRegex(ValueError, "frozen candidate roster changed"):
            replay.legacy_rows(b"{}")


@unittest.skipUnless(os.environ.get("ORG_ORIGINALS") and os.environ.get("ORG_UPSTREAM"),
                     "set exact source replay inputs")
class ExactAdministrativeSources(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.root=Path(os.environ["ORG_ORIGINALS"])
        cls.upstream=subprocess.check_output(["git","-C",os.environ["ORG_UPSTREAM"],"show",
                                               replay.ROSTER_COMMIT+":"+replay.ROSTER_PATH])
        cls.checked=replay.legacy_rows(cls.upstream)

    def test_reproducible_all_rows_and_non_promotions(self):
        expected=Path(__file__).with_name("ledger.json").read_bytes()
        result=replay.build(self.upstream,self.root)
        self.assertEqual((json.dumps(result, ensure_ascii=False, indent=2)+"\n").encode(),expected)
        c=result["coverage"]
        self.assertEqual((c["rosterRows"],c["rosterCountries"],c["distinctPriorAdministrativeObservations"],
                          c["newAdministrativeObservations"],c["newOriginalSelections"]),(41,20,16,3,6))
        self.assertEqual(c["rosterDispositionCounts"],{"supported_at_administrative_grain":9,
                         "historical_or_context_only":9,"held_or_unavailable":6,"not_admitted":17})
        self.assertEqual([r["ordinal"] for r in result["candidateDispositions"]],list(range(1,42)))
        self.assertEqual((c["confirmedPhysicalSites"],c["qualifiedCoordinatePoints"],c["admittedExternalPartners"],
                          c["runtimeRecordsAdded"]),(0,0,0,0))
        for private_or_unverified in ("CHEMIN DE L'ARMEE", "15-17 15 AVENUE", "ALLÉE DE LA CHAVANNERIE",
                                      "dirigeants", "3002806856", "3005261996", "address_line_1",
                                      "sourceFields", "activityCode", "zip_as_filed"):
            self.assertNotIn(private_or_unverified,expected.decode())

    def test_separate_source_namespaces_coaddress_and_unavailability(self):
        result=replay.build(self.upstream,self.root)
        d={r["ordinal"]:r for r in result["candidateDispositions"]}
        obs={r["observationId"]:r for r in result["observations"]}
        self.assertEqual(d[4]["basis"],"fda_snapshot_no_f_record")
        self.assertEqual(d[7]["observationRefs"],["us-fda:fei:3009022753:refusal"])
        self.assertEqual(obs[d[7]["observationRefs"][0]]["grain"],"historical_refusal_manufacturer_address_label")
        self.assertEqual(d[9]["observationRefs"],["us-fda:fei:3008386529"])
        self.assertEqual(d[7]["administrativeContextRefs"],d[9]["administrativeContextRefs"])
        self.assertNotEqual(d[9]["observationRefs"],d[9]["administrativeContextRefs"])
        self.assertEqual(d[3]["observationRefs"],["us-fda:fei:3004737529"])
        self.assertNotIn("observationRefs",d[16])
        self.assertNotIn("observationRefs",d[41])
        self.assertEqual(d[12]["joins"],"administrative_label_only")
        self.assertNotIn("observationRefs",d[19])
        self.assertEqual(d[22]["joins"],"no_address_bridge")
        self.assertEqual(d[34]["basis"],"reuse_restricted")
        self.assertEqual(d[37]["basis"],"ordinary_public_query_blocked")

    def test_rejects_missing_exact_nested_key_peer_private_and_dates(self):
        item=replay.NEW[0]; i,k,s,*_=item
        unit=replay.decode((self.root/(k+".json")).read_bytes())
        orig=replay.decode((self.root/(s+".json")).read_bytes())
        for change,msg in (("none","outer seat"),("duplicate","outer seat"),("peer","registered-seat key"),
                           ("private","registered-seat key"),("date","municipality or date")):
            payload=copy.deepcopy(orig)
            selected=payload["results"][0]["matching_etablissements"]
            if change=="none": selected.clear()
            if change=="duplicate": selected.append(selected[0].copy())
            if change=="peer": selected[0]["siret"]="30457843800018"
            if change=="private": selected[0]["statut_diffusion_etablissement"]="P"
            if change=="date": selected[0]["date_creation"]="2000-12-01"
            with self.subTest(change=change), self.assertRaisesRegex(ValueError,msg):
                replay.project_fr(item,self.checked[i-1],unit,payload)

    def test_rejects_changed_label_or_address_cannot_be_promoted(self):
        item=replay.NEW[2]; i,k,s,*_=item
        unit=replay.decode((self.root/(k+".json")).read_bytes())
        orig=replay.decode((self.root/(s+".json")).read_bytes())
        _, same=replay.project_fr(item,self.checked[i-1],unit,orig)
        self.assertFalse(same)
        private_address=orig["results"][0]["matching_etablissements"][0]["adresse"]
        forged={**self.checked[i-1],"address":private_address}
        with self.assertRaisesRegex(ValueError,"unexpected discovery"):
            replay.project_fr(item,forged,unit,orig)
        unit["results"][0]["siren"]="305151409"
        with self.assertRaisesRegex(ValueError,"wrong public legal unit"):
            replay.project_fr(item,self.checked[i-1],unit,orig)
