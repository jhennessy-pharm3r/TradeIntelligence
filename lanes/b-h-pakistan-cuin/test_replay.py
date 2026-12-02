import unittest

from replay import (ARCHIVE_NAME, COMPANY_NAME, close_cuin_pair, company_identity,
                    competition_context, count_form_cells, names_from_registry_page,
                    pin, redact_one_request_token, timeline_year, verify)


def page(token, heading=COMPANY_NAME, cuin="0063262"):
    return (f'<html><section class="legal-info-sec">'
            f'<h3>{heading}</h3><p><b>CUIN: </b>{cuin} / DOI 29/10/2007</p></section>'
            f'<input type="hidden" class="XID" id="XID" value="{token}" /></html>').encode()


class EvidenceScopeTests(unittest.TestCase):
    def test_zero_padding_is_pair_scoped_not_a_similar_name_match(self):
        self.assertEqual(close_cuin_pair("63262", "0063262", 7), "0063262")
        for short,long,width in [("437","0000437",7),("3558","0003558",7),("63262","063262",7),
                                 ("63262","0063263",7),("63262","0063262",6),("63262 extra","0063262",7)]:
            with self.subTest(short=short,long=long,width=width), self.assertRaises(ValueError):
                close_cuin_pair(short,long,width)

    def test_registry_target_and_neighbours_require_their_exact_numbered_rows(self):
        def w(x,y,s):
            return f'<word xMin="{x}" yMin="{y}">{s}</word>'
        body = "".join(w(56,y,item)+w(81,y,name)+w(510,y,"30-Apr-19")
                       for y,item,name in [(100,"437","MARTIN DOW MARKER LIMITED"), (114,"63262",ARCHIVE_NAME),
                                           (128,"3558","MARTIN DOW MARKERS LIMITED")])
        xml=f"<page>{body}</page>"
        # The actual XML has a document root with a nested page.
        wrapped=f"<doc>{xml}</doc>"
        self.assertEqual(names_from_registry_page(wrapped)["63262"],(ARCHIVE_NAME,"2019-04-30"))
        for changed in (wrapped.replace("63262","437"),wrapped.replace(ARCHIVE_NAME,"MARTIN DOW MARKER LIMITED"),
                        wrapped.replace("3558","63262")):
            with self.assertRaises(ValueError):
                names_from_registry_page(changed)

    def test_company_name_cuin_and_self_reported_date_share_one_legal_block(self):
        self.assertEqual(company_identity(page("a"*40).decode()),("0063262","2007-10-29"))
        for bad in (page("a"*40, cuin="63262"), page("a"*40, heading="Martin Dow Marker Limited"),
                    page("a"*40).replace(b"29/10/2007",b"29/02/2007"), page("a"*40)*2):
            with self.assertRaises(ValueError):
                company_identity(bad.decode())

    def test_exact_vs_volatile_html_content_fail_closed(self):
        a=page("a"*40)
        source=dict(original_captures=[pin(a)],content_pin_excluding_single_xid=pin(redact_one_request_token(a)))
        self.assertTrue(verify(a,source,"company-about.html"))
        b=page("b"*40)
        self.assertFalse(verify(b,source,"company-about.html",content_equivalence=True))
        with self.assertRaises(ValueError):
            verify(b,source,"company-about.html")
        for bad in (page("b"*40,cuin="0063263"), b+b, b.replace(b' id="XID"', b' id="OTHER"'),
                    b.replace(b'b'*40,b'c'*39)):
            with self.assertRaises(ValueError):
                verify(bad,source,"company-about.html",content_equivalence=True)

    def test_exact_seven_cell_format_guard(self):
        header=b"P5\n195 18\n255\n"
        cols={11,36,61,87,112,137,162,187}
        self.assertEqual(count_form_cells(header+bytes(0 if i in cols else 255 for i in range(195))*18),7)
        with self.assertRaises(ValueError):
            count_form_cells(header+bytes(0 if i in cols-{187} else 255 for i in range(195))*18)

    def test_competition_and_group_context_not_interchangeable(self):
        ccp="""24. Acquisition of shares of Merck Specialities (Private) Limited by Martin Dow
                Limited.
            25. Acquisition of shares of Merck (Private) Limited by Martin Dow Limited.
            26. Fixture end.
            Annual Report 2017"""
        entries=competition_context(ccp)
        self.assertNotEqual(entries[0]["named_target"],entries[1]["named_target"])
        self.assertTrue(all("cuin" not in x for x in entries))
        with self.assertRaises(ValueError):
            competition_context(ccp.replace("Merck Specialities (Private) Limited","Merck (Private) Limited"))
        original='<div class="swiper-slide"><li class="active-li"><h5>2021</h5></li><h4>Launch of a new identity for Martin Dow Specialities Ltd.</h4></div>'
        self.assertEqual(timeline_year(original),2021)
        for bad in (original.replace("2021","2017"),original+original):
            with self.assertRaises(ValueError):
                timeline_year(bad)


if __name__ == "__main__":
    unittest.main()
