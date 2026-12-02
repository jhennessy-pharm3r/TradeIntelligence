import copy
import json
import os
from pathlib import Path
import re
import unittest

import replay

HERE=Path(__file__).resolve().parent


class ReplayTests(unittest.TestCase):
    def test_adjacent_date_split_follows_contract_id_not_page(self):
        pages=[
            "Identifiant du marché : 417383",
            "Date de conclusion du marché : 14/11/2025\n"
            "Identifiant du marché : 417384",
            "Date de conclusion du marché : 27/10/2025",
        ]
        fields=replay.contract_blocks(pages)
        self.assertIn("14/11/2025",fields["417383"])
        self.assertNotIn("27/10/2025",fields["417383"])
        self.assertIn("27/10/2025",fields["417384"])
        self.assertNotIn("14/11/2025",fields["417384"])
        self.assertRaises(ValueError,replay.contract_blocks,[pages[0],pages[0]])

    def test_unique_selection_fails_closed_for_duplicates_or_absence(self):
        self.assertRaises(ValueError,replay.one,[{"id":"other"}],lambda r:r["id"]=="exact","fixture")
        self.assertRaises(ValueError,replay.one,[{"id":"exact"}]*2,lambda r:r["id"]=="exact","fixture")

    def test_projection_keeps_registry_numbers_outside_notice_roles(self):
        proof=json.loads((HERE/"receipt.json").read_bytes())
        notice=proof["award"]
        self.assertEqual([notice["buyer"]["organization_ref"],notice["composite"]["organization_ref"]],["ORG-0002","ORG-0017"])
        self.assertEqual(notice["composite"]["notice_registration_field"],"1532037-1-53-1")
        self.assertEqual(notice["buyer"]["notice_registration_field"],"84051")
        self.assertEqual([(r["organization_name"],r["role"]) for r in notice["attributed_roles"]],[
            ("DIAGNOSTICA STAGO","contract holder"),("STAGO BIOCARE","co-contractor")])
        flattened=json.dumps(notice)
        for r in proof["separate_registry_identity_context"]:
            self.assertNotIn(r["siren"],flattened)
        self.assertEqual(notice["agreement_signature_date"],"2025-10-27")
        self.assertEqual(notice["notice_issue_date"],"2025-12-22")
        self.assertEqual(notice["dila_publication_index_date"],"2025-12-24")
        self.assertEqual(proof["separate_registry_identity_context"][-1]["reported_legal_creation_date"],"2018-06-29")
        self.assertEqual(proof["separate_first_party_context"][-1]["reported_year"],2018)
        self.assertEqual(proof["counts"]["notice_settled_contracts_screened"],
                         proof["counts"]["admitted_contract_role_chains"]+proof["counts"]["other_contract_chains_excluded"])

    def test_projection_minimizes_sensitive_or_irrelevant_source_fields(self):
        raw=(HERE/"receipt.json").read_text()
        for forbidden in (r"(?i)@stago",r"(?i)Techniqu",r"(?i)monetary",r"(?i)@ugap",
                          r"(?i)PostalAddress",r"(?i)buyerprofileuri",r"(?i)beneficialowner",
                          r"(?i)Quantra|\bFIB\b|réactif|reagent|241215",r"(?i)<html",r"(?i)PDF-[0-9]"):
            self.assertIsNone(re.search(forbidden,raw))
        pinned=json.loads((HERE/"source-pins.json").read_bytes())
        self.assertEqual(sum(x["successful_equal_captures"] for x in pinned.values()),15)
        self.assertEqual(pinned["award.xml"]["repeat_outcome"],"HTTP 503; no retry")

    @unittest.skipUnless(os.getenv("BOAMP_ORIGINALS"),"retained originals not bundled")
    def test_replay_all_retained_originals_and_mutation_guard(self):
        path=Path(os.environ["BOAMP_ORIGINALS"])
        pins=json.loads((HERE/"source-pins.json").read_bytes())
        self.assertEqual(replay.project(path,pins),json.loads((HERE/"receipt.json").read_bytes()))
        altered=copy.deepcopy(pins)
        altered["award.pdf"]["sha256"]="0"*64
        with self.assertRaisesRegex(ValueError,"Original bytes changed"):
            replay.project(path,altered)
        api=json.loads((path/"award-a.json").read_bytes())["results"][0]
        notice=json.loads(api["donnees"])["EFORMS"]["ContractAwardNotice"]
        index=json.loads(api["gestion"])
        ext=notice["ext:UBLExtensions"]["ext:UBLExtension"]["ext:ExtensionContent"]["efext:EformsExtension"]
        contracts=ext["efac:NoticeResult"]["efac:SettledContract"]
        exact=next(r for r in contracts if r["efac:ContractReference"]["cbc:ID"]=="417384")
        exact["cbc:IssueDate"]="2025-11-14+01:00"
        with self.assertRaisesRegex(ValueError,"Changed exact contract/date"):
            replay.award_fields(notice,index)


if __name__=="__main__":
    unittest.main()
