"""Synthetic fixtures only. No claim of FDA original acquisition or replay."""
import copy
import csv
from hashlib import sha256
import io
from pathlib import Path
import tempfile
import unittest
import zipfile
from replay import FIELD_INDEX, PROJECTION_BLOBS, compressed_digest, digest_file, evidence_id, git_json, verify_archive

class OriginalReplayTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path=Path(self.temp.name)/"fixture.zip"
        header=list(FIELD_INDEX.values())
        source=["v"+str(i) for i in FIELD_INDEX]
        source[4]="A quoted, multi-line\nsynthetic value"
        buf=io.StringIO(newline="")
        w=csv.writer(buf)
        w.writerow(header);w.writerow(source);w.writerow(["other"]*len(header));w.writerow(["short"])
        payload=buf.getvalue().encode("utf-8-sig")
        note=b"synthetic ancillary member"
        with zipfile.ZipFile(self.path,"w",compression=zipfile.ZIP_DEFLATED) as z:
            z.writestr("week.csv",payload);z.writestr("note.txt",note)
        members=[]
        with zipfile.ZipFile(self.path) as z:
            for info in z.infolist():
                is_csv=info.filename.endswith(".csv")
                members.append({"member":info.filename,"archiveMember":info.filename,
                    "compressedBytes":info.compress_size,"decompressedBytes":info.file_size,
                    "sourceMemberCrc32":f"{info.CRC:08x}","crcValidated":True,
                    "sourceMemberCompressedSha256":compressed_digest(self.path,info),
                    "sourceMemberUncompressedSha256":sha256(z.read(info)).hexdigest(),
                    "rows_scanned":3 if is_csv else 0,"rows_accepted":2 if is_csv else 0,
                    "rows_rejected":1 if is_csv else 0,"unmatched":1 if is_csv else 0,
                    "confirmed_fei":1 if is_csv else 0,"name_or_filer_review":0})
        self.manifest={"month":"2016-01","official_archive_url":"https://datadashboard.fda.gov/content/sdata/Shipment-Details-2016-01.zip",
            "archive_bytes":self.path.stat().st_size,"archive_sha256":digest_file(self.path),"source_members":members,
            "counts":{"source_rows_scanned":3,"rows_accepted":2,"rows_rejected":1,"unmatched":1,
                      "confirmed_manufacturer_fei":1,"manufacturer_name_review":0,"filer_name_review":0}}
        row=[""]*16
        for i,value in zip(FIELD_INDEX,source):
            row[i]=value
        row[0]=evidence_id("2016-01","week.csv",2);row[2:5]=[0,2,0]
        self.selected={"week.csv":{2:row},"note.txt":{}}

    def test_all_real_projection_blobs_match_their_exact_pins(self):
        root=Path(__file__).resolve().parents[2]/"src"/"trade-lines"
        self.assertEqual(len(PROJECTION_BLOBS),12)
        for name,pin in PROJECTION_BLOBS.items():
            with self.subTest(name=name):
                self.assertRegex(pin,r"^[0-9a-f]{40}$")
                self.assertIsNotNone(git_json(root/name,pin))

    def test_exact_synthetic_original_and_multiline_locator(self):
        receipt=verify_archive(self.path,self.manifest,self.selected)
        self.assertEqual(receipt["membersChecked"],2)
        self.assertEqual(receipt["selectedFieldLocatorsChecked"],1)
        self.assertEqual(receipt["counts"]["rows_scanned"],3)
        self.assertEqual(receipt["counts"]["rows_rejected"],1)
        self.assertNotIn("synthetic value",str(receipt))
        self.assertIn("not established",receipt["scope"])

    def assert_bad(self, edit_manifest=None, edit_selected=None, message=""):
        m,s=copy.deepcopy(self.manifest),copy.deepcopy(self.selected)
        if edit_manifest: edit_manifest(m)
        if edit_selected: edit_selected(s)
        with self.assertRaisesRegex(ValueError,message):
            verify_archive(self.path,m,s)

    def test_wrong_zip_size(self):
        self.assert_bad(lambda m:m.update(archive_bytes=1),message="ZIP size")
    def test_wrong_zip_hash(self):
        self.assert_bad(lambda m:m.update(archive_sha256="0"*64),message="ZIP SHA-256")
    def test_wrong_compressed_hash(self):
        self.assert_bad(lambda m:m["source_members"][0].update(sourceMemberCompressedSha256="0"*64),message="compressed member")
    def test_wrong_uncompressed_hash(self):
        self.assert_bad(lambda m:m["source_members"][0].update(sourceMemberUncompressedSha256="0"*64),message="uncompressed member")
    def test_wrong_selected_field(self):
        self.assert_bad(edit_selected=lambda s:s["week.csv"][2].__setitem__(6,"tampered"),message="Selected field mismatch")
    def test_wrong_selected_id(self):
        self.assert_bad(edit_selected=lambda s:s["week.csv"][2].__setitem__(0,"wrong"),message="identity mismatch")
    def test_missing_selected_row(self):
        def edit(s):
            s["week.csv"][99]=s["week.csv"].pop(2)
        self.assert_bad(edit_selected=edit,message="locator absent")
    def test_rejected_selected_row(self):
        def edit(s):
            s["week.csv"][4]=s["week.csv"].pop(2)
        self.assert_bad(edit_selected=edit,message="selected source row rejected|Selected source row rejected")
    def test_missing_member(self):
        self.assert_bad(edit_selected=lambda s:s.pop("note.txt"),message="member inventory")
    def test_incorrect_member_count(self):
        self.assert_bad(lambda m:m["source_members"][0].update(rows_scanned=99),message="member count")
    def test_incorrect_month_count(self):
        self.assert_bad(lambda m:m["counts"].update(rows_accepted=99),message="archive totals")

if __name__=="__main__":
    unittest.main()
