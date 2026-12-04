import importlib.util,pathlib,unittest
spec=importlib.util.spec_from_file_location("discovery",pathlib.Path(__file__).with_name("discover-stago-fda-group-applicants.py"))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class Tests(unittest.TestCase):
 def test_distinctive_group_names_are_leads_not_ownership(self):
    self.assertEqual(m.classify("Diagnostica-Stago, Inc.","An instrument","JPA",{"JPA"})["discoveryBasis"],"distinctive-group-applicant-name")
    self.assertIsNone(m.classify("Stagoland Instruments","Other device","JPA",{"JPA"}))
    self.assertIsNone(m.classify("Synapse Medical","Other device","JPA",{"JPA"}))
 def test_broad_predecessor_requires_both_marker_and_code(self):
    self.assertIsNone(m.classify("Trinity Biotech","Unrelated assay","JPA",{"JPA"}))
    self.assertIsNone(m.classify("Trinity Biotech","TriniCLOT lupus kit","ZZZ",{"GIR"}))
    r=m.classify("Sigma Diagnostics, Inc.","ACCUCLOT CONTROL","GIR",{"GIR"})
    self.assertEqual(r["discoveryBasis"],"historical-applicant-product-marker-and-known-code")
    self.assertEqual(r["productMarker"],"ACCUCLOT")
if __name__=="__main__":unittest.main()
