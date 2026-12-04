import importlib.util,pathlib,tempfile,unittest
p=pathlib.Path(__file__).with_name("replay-stago-subsequent-codes.py")
s=importlib.util.spec_from_file_location("codes",p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
def fixture(key,primary,date,additional):
    fields=[("510(k) Number",key),("Classification Product Code",primary),("Decision Date",date)]
    if additional is not None:fields.append(("Subsequent Product Codes",additional))
    return ("<html><table>"+''.join(f"<tr><td>{k}</td><td>{v}</td></tr>" for k,v in fields)+"</table></html>").encode()
class ExactCodes(unittest.TestCase):
    def test_cohort(self):
        rows=m.cohort();self.assertEqual([r["application"] for r in rows],list(m.KEYS))
    def test_exact_subsequent_field(self):
        raw=fixture("K111822","KFF","10/26/2011","<a>GGN</a>&nbsp;<a>JIS</a>")
        fields=m.parse(raw,"utf-8")
        self.assertEqual(fields["subsequentCodes"],["GGN","JIS"])
        refs=m.project(m.cohort()[1],fields)
        self.assertEqual(len(refs),18)
        self.assertTrue(all(r["status"]=="source-declared-subsequent-code" for r in refs))
        for extra in ["GGN GGN","KFF JIS","GGN OTHER",""]:
            with self.assertRaises(ValueError):m.parse(fixture("K111822","KFF","10/26/2011",extra),"utf-8")
        with self.assertRaises(ValueError):m.project(m.cohort()[1],{**fields,"decisionDate":"2012-01-01"})
    def test_unresolved_and_source_fail_closed(self):
        def fetch(key):
            if key=="K061803":raise TimeoutError()
            if key=="K111822":return fixture(key,"KFF","10/26/2011","GGN"),"utf-8",m.source_url(key)
            return fixture(key,"JPA","04/27/2026","DAP GGW GJS KFF KQJ"),"utf-8",m.source_url(key)
        with tempfile.TemporaryDirectory() as tmp:
            report=m.run(pathlib.Path(tmp)/"receipt.json",fetch)
        self.assertEqual(report["summary"],{"detailTargets":3,"originalFieldsMatched":2,"otherCodeReferences":30,"subsequentCodeReferences":19,"unresolvedReferences":11,"runtimeAdmissions":0})
        self.assertFalse(m.exact_url(m.source_url("K111822")+"&extra=1","K111822"))
        self.assertFalse(m.exact_url(m.source_url("K111822"),"K061803"))
    def test_spacer_cells_and_nested_label_value_structures(self):
        html=b"""<html><div><table><tr><td><strong>510(k) Number:</strong></td><td>&nbsp;</td><td>K111822</td></tr>
        <tr><td>Classification <span>Product Code</span></td><td><a>KFF</a></td></tr></table>
        <dl><dt>Decision Date</dt><dd>10/26/2011</dd></dl>
        <div><div><span>Subsequent Product Codes</span></div><div><a>GGN</a> <a>JIS</a></div></div>
        <div hidden><span>510(k) Number</span><span>K000000</span></div></div></html>"""
        fields=m.parse(html,"utf-8")
        self.assertEqual(fields["application"],"K111822")
        self.assertEqual(fields["primaryCode"],"KFF")
        self.assertEqual(fields["decisionDate"],"2011-10-26")
        self.assertEqual(fields["subsequentCodes"],["GGN","JIS"])
        duplicated=html.replace(b"</dl>",b"<dt>Decision Date</dt><dd>10/26/2011</dd></dl>")
        with self.assertRaises(m.FieldProblem) as e:m.parse(duplicated,"utf-8")
        self.assertEqual(e.exception.reason,"missing-or-ambiguous-decisionDate")
        self.assertEqual(e.exception.diagnostic["decisionDate"]["structuredPairs"],2)
    def test_unstructured_subsequent_label_fails_closed(self):
        data=fixture("K111822","KFF","10/26/2011",None).replace(b"</html>",b"<p>Subsequent Product Codes</p></html>")
        with self.assertRaises(m.FieldProblem):m.parse(data,"utf-8")
    def test_singular_subsequent_label_and_ambiguity(self):
        raw=fixture("K111822","KFF","10/26/2011","GGN JIS").replace(b"Subsequent Product Codes",b"Subsequent Product Code")
        fields=m.parse(raw,"utf-8")
        self.assertEqual(fields["subsequentCodes"],["GGN","JIS"])
        self.assertEqual(len(m.project(m.cohort()[1],fields)),18)
        duplicate=raw.replace(b"</table>",b"<tr><td>Subsequent Product Codes</td><td>GGN JIS</td></tr></table>")
        with self.assertRaises(m.FieldProblem):m.parse(duplicate,"utf-8")
        unstructured=fixture("K111822","KFF","10/26/2011",None).replace(b"</html>",b"<p>Subsequent Product Code</p></html>")
        with self.assertRaises(m.FieldProblem):m.parse(unstructured,"utf-8")
if __name__=="__main__":unittest.main()
