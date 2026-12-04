import importlib.util
import io
import unittest
import zipfile
from pathlib import Path

path=Path(__file__).resolve().parents[1]/"scripts/replay-stago-public-application-gaps.py"
spec=importlib.util.spec_from_file_location("replay",path)
m=importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

def fixture(lines):
    data=io.BytesIO()
    with zipfile.ZipFile(data,"w") as z:
        z.writestr("pmn96cur.txt","KNUMBER|APPLICANT|DEVICENAME|DECISIONDATE|DECISION|PRODUCTCODE|TYPE|CONTACT\n"+"\n".join(lines)+"\n")
    return data.getvalue()

def edge(k):
    return {"application":k,"decisions":[],"listingOrdinals":[1],"udiOrdinals":[]}

class TestReplay(unittest.TestCase):
    def test_exact_keys_original_roles_and_no_contact(self):
        k="K000001"
        raw=fixture(["K000001|Other Applicant|Device A|01/02/2000|SESE|JPA|Traditional|PRIVATE CONTACT","K999999|Unrelated|Other|01/02/2000|SESE|JPA|Traditional|OTHER CONTACT"])
        receipt=m.replay(raw,{k:edge(k)},[],[{"application":k,"id":"registration-index-0001","fei":"100","establishment":"Stago","label":"Device A","code":"JPA"}])
        self.assertEqual(receipt["coverage"]["archiveMatched"],1)
        self.assertEqual(receipt["archive"]["scannedLogicalRows"],2)
        row=receipt["rows"][0]
        self.assertEqual(row["archiveRecordNumbers"],[2])
        self.assertEqual(row["currentHolder"],"unknown")
        self.assertEqual(row["publicationStatus"],"held")
        self.assertEqual(row["applicantComparison"],"different-or-unmatched-literal-names-not-ownership")
        self.assertNotIn("CONTACT",str(receipt))
        self.assertNotIn("K999999",str(receipt))
    def test_missing_duplicate_and_malformed_remain_held(self):
        rows=["K000001|A|X|01/02/2000|SESE|JPA|Traditional|","K000001|A|X|01/02/2000|SESE|JPA|Traditional|","K000002|B|Y|bad-date|SESE|JPA|Traditional|"]
        keys={k:edge(k) for k in ("K000001","K000002","K000003")}
        r=m.replay(fixture(rows),keys,[],[])
        self.assertEqual([x["status"] for x in r["rows"]],["duplicate-key-conflict","malformed-selected-row","not-found-in-this-archive"])
        self.assertEqual(r["coverage"]["integrated"],0)
        self.assertEqual(r["coverage"]["archiveMatched"],0)
    def test_invalid_input_and_html_discrepancy(self):
        raw=fixture(["K000001|A|X|01/02/2000|SESE|JPA|Traditional|"])
        with self.assertRaises(ValueError):
            m.replay(raw,{"unrecognized":edge("unrecognized")},[],[])
        r=m.replay(raw,{"K000001":edge("K000001")},[{"application":"K000001","applicant":"B","deviceName":"X","decisionDate":"2000-01-02","decisionCode":"SESE","productCode":"JPA","submissionType":"Traditional"}],[])
        self.assertEqual(r["rows"][0]["htmlDifferences"],["applicant"])
        self.assertEqual(r["rows"][0]["htmlStatus"],"field-discrepancy-review")

    def test_cross_partition_conflict_and_unique_partition(self):
        keys={k:edge(k) for k in ("K000001","K000002","K000003")}
        captures=[]
        for i,part in enumerate(m.PARTITIONS):
            rows=[]
            if i<2: rows.append("K000001|A|X|01/02/2000|SESE|JPA|Traditional|")
            if i==4: rows.append("K000002|A|Y|01/02/2000|SESE|JPA|Traditional|")
            raw=io.BytesIO()
            with zipfile.ZipFile(raw,"w") as z:
                z.writestr(part+".txt","KNUMBER|APPLICANT|DEVICENAME|DECISIONDATE|DECISION|PRODUCTCODE|TYPE|CONTACT\n"+"\n".join(rows)+"\n")
            captures.append(m.replay(raw.getvalue(),keys,[],[],expected_member=part+".txt"))
        result=m.combine(captures,keys)
        self.assertEqual([r["status"] for r in result["rows"]],["cross-partition-conflict","original-archive-matched","not-found-in-all-reviewed-archives"])
        self.assertEqual(result["rows"][1]["archivePartition"],"pmn96cur")
        self.assertEqual(result["coverage"]["archiveMatched"],1)
        with self.assertRaises(ValueError): m.combine(captures[:-1],keys)

if __name__=="__main__":
    unittest.main()
