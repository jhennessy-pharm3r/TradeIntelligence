from copy import deepcopy
from io import StringIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from xml.etree import ElementTree as ET

from replay import COMPANY, DATASET_ID, NEW, PREVIOUS, RESOURCE_ID, URLS, confirm, gazette, register_csv, verify, verify_dataset


def notice(number=COMPANY, changed="23/04/2010", wrapped="LIMITED", heading="REGISTRATION OF CHANGE OF NAME",
           anchor=301, right_date_y=99):
    root=ET.Element("html")
    page=ET.SubElement(root,"page",width="612",height="792")
    for x,y,t in [
        (233,27,"CRO GAZETTE, FRIDAY, 30th April 2010"), (550,27,"3"),
        (168,54,heading+" BETWEEN 23-APR-2010 AND 29-APR-2010"),
        (301,76,"Company"), (301,84,"Number"), (337,76,"Company"), (337,84,"Name"),
        (513,76,"Date Of"), (513,84,"Registration"),
        (20,99,"111111"),(56,99,"OTHER COMPANY FIXTURE LTD"),(241,99,"29/04/2010"),
        (anchor,99,number),(337,99,PREVIOUS+" Changed To TCOAG IRELAND"),
        (337,107,wrapped),(513,right_date_y,changed),
    ]:
        line=ET.SubElement(page,"line",xMin=str(x),yMin=str(y))
        for token in t.split():
            ET.SubElement(line,"word").text=token
    return ET.tostring(root)


def companies(*rows):
    return StringIO("company_num,company_name,company_reg_date,company_name_eff_date,office,person,status\n"+
                    "\n".join(",".join([no,name,first,effect,"omit-fixture","omit-fixture","omit-fixture"])
                                for no,name,first,effect in rows)+"\n")


class ReplayTests(unittest.TestCase):
    def test_gazette_heading_location_and_date_phase(self):
        p=gazette(notice())
        self.assertEqual(p["reportWindowEnd"],"2010-04-29")
        self.assertEqual(p["gazetteIssueDate"],"2010-04-30")
        self.assertEqual(p["previousNameAsShown"],PREVIOUS)
        self.assertEqual(p["newNameAsShown"],NEW)
        self.assertEqual(p["nameChangeRegisteredOn"],"2010-04-23")
        self.assertEqual((p["physicalPage"],p["tableSide"],p["rowOnSide"]),(3,"right",1))

    def test_gazette_wrong_section_place_company_or_wrapped_text_fails(self):
        for changes in ({"heading":"REGISTRATION OF NEW COMPANIES"},{"number":"482052"},{"anchor":20},
                        {"wrapped":"LTD"},{"right_date_y":110},{"changed":"30/04/2010"}):
            with self.subTest(changes=changes),self.assertRaises(ValueError):
                gazette(notice(**changes))

    def test_exact_company_number_binds_dates_without_status_address_or_other_name_match(self):
        good=(COMPANY,NEW,"2010-03-15","2010-04-23")
        other=("99999",NEW,"2010-03-16","2010-04-24")
        p=register_csv(companies(other,good))
        self.assertEqual(p["logicalRecordIncludingHeader"],3)
        self.assertNotIn("omit-fixture",str(p))
        self.assertEqual(p["otherNumberNameOnlyControls"][1]["rows"],1)
        confirm(gazette(notice()),p)
        with self.assertRaisesRegex(ValueError,"disagree"):
            confirm(gazette(notice(changed="24/04/2010")),p)
        for rows in ((other,),(good,good),((COMPANY,PREVIOUS,"2010-03-15","2010-04-23"),),
                     ((COMPANY,NEW,"2010-04-23","2010-04-23"),)):
            with self.subTest(rows=rows),self.assertRaises(ValueError):
                register_csv(companies(*rows))

    def test_exact_open_resource_and_licence_binding(self):
        result={"id":DATASET_ID,"title":"Company Records","license_id":"CC-BY-4.0",
                "license_url":"https://creativecommons.org/licenses/by/4.0/",
                "resources":[{"id":RESOURCE_ID,"url":URLS["companies.csv.zip"],"format":"CSV","last_modified":"fixture"}]}
        with TemporaryDirectory() as tmp:
            p=Path(tmp,"metadata.json")
            p.write_text(json.dumps({"success":True,"result":result}))
            out=verify_dataset(p)
            self.assertEqual(out["licenceIdAsShown"],"CC-BY-4.0")
            for change in ({"license_id":"other"},{"resources":[{**result["resources"][0],"id":"other"}]}):
                p.write_text(json.dumps({"success":True,"result":{**result,**deepcopy(change)}}))
                with self.assertRaises(ValueError):
                    verify_dataset(p)
        with TemporaryDirectory() as tmp:
            p=Path(tmp,"capture")
            p.write_bytes(b"test")
            with self.assertRaisesRegex(ValueError,"Changed original bytes"):
                verify(p,{"bytes":4,"sha256":"0"*64})
