import unittest
from replay import admit

class DecisionParser(unittest.TestCase):
    row=dict(KNUMBER="K082248",APPLICANT="Diagnostica Stago, Inc.",DEVICENAME="STA SATELLITE",
             DECISIONDATE="12/12/2008",DECISION="SESE",PRODUCTCODE="JPA",TYPE="Traditional")
    selected={"K082248":dict(applicant="Diagnostica Stago, Inc.",device_name="STA SATELLITE",decision_date="2008-12-12",product_code="JPA")}
    def test_exact_scope_ignores_nonselected_applicants(self):
        r=admit([dict(self.row,KNUMBER="K040000",APPLICANT="Other"),self.row], self.selected)
        self.assertEqual((r[0]["recordNumber"],r[0]["decisionDate"],r[0]["decisionCode"]),(3,"2008-12-12","SESE"))
    def test_unresolved_duplicate_and_wrong_scope_fail_closed(self):
        for rows in ([],[self.row,self.row],[dict(self.row,DEVICENAME="Other")],[dict(self.row,DECISION="SNSE")],[dict(self.row,PRODUCTCODE="KFF")]):
            with self.subTest(rows=rows), self.assertRaises(ValueError):
                admit(rows,self.selected)
