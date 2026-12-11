import json
import unittest
from pathlib import Path
from replay import same_keys
r=json.loads(Path(__file__).with_name("receipt.json").read_text())
class Boundaries(unittest.TestCase):
    def test_literal_exact_keys(self):
        self.assertEqual(same_keys([{"device_identifier":"00666"},{"device_identifier":"006660"},{"device_identifier":"666"}],"00666"),[{"device_identifier":"00666"}])
        self.assertEqual([len(r["canada"][ref]["stagoRows"]) for ref in ("00666","00667")],[5,9])
        self.assertEqual(r["canada"]["00666"]["excludedExactReferenceRows"],[{"reason":"exact_reference_collision_non_stago"}])
    def test_identifier_dates_are_not_device_dates(self):
        left=next(x for x in r["canada"]["00666"]["stagoRows"] if x["device"]==1007606)
        right=next(x for x in r["canada"]["00667"]["stagoRows"] if x["device"]==1007606)
        self.assertEqual((left["identifierEndDate"],right["identifierEndDate"]),("2023-01-10",None))
        self.assertEqual((left["deviceEndDate"],right["deviceEndDate"]),(None,None))
        self.assertFalse(r["boundary"]["currentLegalAuthorizationInferred"])
    def test_later_register_is_not_a_frozen_2018_snapshot(self):
        win=r["laterRegisterIdentifierIntervalsSpanningNoticeStart"]
        self.assertEqual(r["noticeStartDateAsPrinted"],"2018-07-18")
        self.assertEqual([len(win[ref]) for ref in ("00666","00667")],[2,4])
        ids={x["device"] for x in win["00667"]}
        current_style={x["device"] for x in r["canada"]["00667"]["stagoRows"] if x["identifierEndDate"] is None}
        self.assertTrue(ids.isdisjoint(current_style))
    def test_cl_vs_ci_is_not_normalized_away(self):
        self.assertEqual(r["exactNormalizedNoticeHeadings"],4)
        self.assertEqual(r["qualifiedNoticeHeading"]["matchClass"],"qualified_not_exact_name")
    def test_distinct_us_dIs_and_applications(self):
        refs=list(r["us"].values())
        self.assertEqual([x["dI"] for x in refs],["03607450006667","03607450006674"])
        self.assertEqual([x["historicalSubmission"]["kNumber"] for x in refs],["K922565","K922040"])
        self.assertTrue(all(x["catalogueAsFiled"] is None and x["labelerAsFiled"]=="DIAGNOSTICA STAGO" for x in refs))
        self.assertEqual([r["canada"][ref]["searchedUsDiResponseRows"] for ref in ("00666","00667")],[0,0])

if __name__=="__main__":
    unittest.main()
