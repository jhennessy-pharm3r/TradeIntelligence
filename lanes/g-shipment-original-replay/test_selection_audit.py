import csv
import io
from pathlib import Path
import tempfile
import unittest
import zipfile
from selection_audit import classifier,scan_manufacturer_selection

class SelectionAuditTests(unittest.TestCase):
    def test_fei_precedes_name(self):
        classify=classifier({"123"},("DIAGNOSTICA STAGO",))
        self.assertEqual(classify({"Manufacturer FEI Number":" 123 ","Manufacturer Legal Name":"DIAGNOSTICA STAGO"}),0)

    def test_whole_token_prefix_and_punctuation(self):
        classify=classifier(set(),("DIAGNOSTICA STAGO","T COAG"))
        self.assertEqual(classify({"Manufacturer Legal Name":"Diagnostica-Stago, Inc."}),1)
        self.assertEqual(classify({"Manufacturer Legal Name":"T-Coag Ltd"}),1)
        self.assertIsNone(classify({"Manufacturer Legal Name":"Diagnostica Stagold"}))
        self.assertIsNone(classify({"Manufacturer Legal Name":"Not Diagnostica Stago"}))
        self.assertIsNone(classify({"Filer Legal Name":"Diagnostica Stago"}))

    def fixture(self):
        tmp=tempfile.TemporaryDirectory();self.addCleanup(tmp.cleanup)
        path=Path(tmp.name)/"fixture.zip"
        data=io.StringIO(newline="")
        writer=csv.writer(data)
        writer.writerow(["Entry/DOC/Line","Product Code","Country Of Origin","Manufacturer FEI Number","Manufacturer Legal Name"])
        writer.writerow(["line1","code","FR","123","Company"])
        writer.writerow(["line2","code","FR","456","Diagnostica-Stago Ltd"])
        writer.writerow(["line3","code","FR","789","Not a match"])
        writer.writerow(["short"])
        with zipfile.ZipFile(path,"w",compression=zipfile.ZIP_DEFLATED) as z:
            z.writestr("member.csv",data.getvalue())
        return path

    def test_full_current_rule_reconciles(self):
        selected={"member.csv":{2:["","","",2,0],3:["","","",3,1]}}
        result=scan_manufacturer_selection(self.fixture(),selected,{"123"},("DIAGNOSTICA STAGO",))
        self.assertEqual(result["status"],"reconciled")
        self.assertEqual(result["counts"]["sameLocatorAndClass"],2)
        self.assertEqual(result["counts"]["rowsRejected"],1)

    def test_disagreement_is_retained_not_reclassified(self):
        selected={"member.csv":{2:["","","",2,1],4:["","","",4,0]}}
        result=scan_manufacturer_selection(self.fixture(),selected,{"123"},("DIAGNOSTICA STAGO",))
        self.assertEqual(result["status"],"selection-drift")
        for key in ("additionalCurrentRuleLocators","pinnedLocatorsNotSelectedByCurrentRule","classificationDrift"):
            self.assertEqual(result["counts"][key],1)
        self.assertNotIn("Diagnostica-Stago Ltd",str(result))
