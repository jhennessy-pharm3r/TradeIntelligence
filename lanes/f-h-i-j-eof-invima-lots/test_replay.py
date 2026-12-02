from hashlib import sha256
import unittest
from urllib.parse import urlsplit

from replay import (CO_NAME, DISTRIBUTOR, EOF_PDF, GR_NAME, INVIMA_PDF, NOTE_HEAD, NOTE_TAIL,
                    compare, invima_reviewed_envelope, parse_eof, parse_invima, verify_invima_html)


def eof():
    pdf = (f"Χολαργός 17/7/2026\nΑρ.Πρωτ.: 89087\nΘΕΜΑ: Ανάκληση της παρτίδας 272955, {GR_NAME}.\n"
           f"Κατασκευαστής: Fixture\nΔιάθεση στην Ελληνική αγορά: {DISTRIBUTOR}\nΑΠΟΦΑΣΗ\n")
    html = (f'<meta property="article:published_time" content="2026-07-20T10:39:33+03:00">'
            f'<h1>Ανάκληση της παρτίδας 272955, {GR_NAME}.</h1>'
            f'<p>Αρ. πρωτ.: 89087</p><a href="{EOF_PDF}">PDF</a>')
    return pdf, html


def co():
    first = (f"Alerta No. 254-2026\nBogotá, 20 Agosto de 2026\nNombre del producto: {CO_NAME}\n"
             f"Referencia(s) / Código(s): 00597\nLote(s) / Serial(es): 272955\n{NOTE_HEAD}\n")
    second = NOTE_TAIL + "\nfixture omission guard"
    html = (f'<p>Alerta sanitaria</p><p>ALERTA No. 254-2026</p><h1>{CO_NAME}</h1>'
            f'<p>Publicada el <span>20-08-2026</span></p><p>272955</p><p>{NOTE_HEAD} {NOTE_TAIL}</p>'
            f'<a href="{urlsplit(INVIMA_PDF).path}">PDF</a><p>fixture omission guard</p>')
    return first, second, html


def envelope(token, image="/false", extra="published fixture"):
    prefix = "<h5 class=\"fixture\">&nbsp; &nbsp; &nbsp;&nbsp;<img src=\""
    return (f'    csrf_token: "{token}",\n'
            f'  {prefix}{image}" alt class="fixture" loading="lazy"/>Síganos</h5>\n{extra}\n').encode()


class ScopeTests(unittest.TestCase):
    def test_sources_have_distinct_dates_action_type_and_scope(self):
        gr, inv = parse_eof(*eof()), parse_invima(*co())
        self.assertEqual((gr["decisionDate"], gr["postingDate"]), ("2026-07-17","2026-07-20"))
        self.assertEqual(inv["pdfIssueDate"],inv["webPublicationDate"])
        self.assertEqual(inv["pdfIssueDate"],"2026-08-20")
        self.assertIsNone(gr["productReferenceFromSource"])
        self.assertEqual(inv["productReferenceFromSource"],"00597")
        self.assertNotIn("fixture omission guard",str(inv))
        self.assertFalse(compare(gr,inv)["combinedEventEstablished"])

    def test_wrong_document_greek_reference_or_misplaced_attribution_fail(self):
        pdf, post = eof()
        with self.assertRaises(ValueError):
            parse_eof(pdf+"00597\n",post)
        with self.assertRaises(ValueError):
            parse_eof(pdf,post.replace(EOF_PDF,"https://example.org/other.pdf"))
        a,b,c = co()
        for changed in (
            (a,b,c.replace('/alertas-sanitarias/9999/pdf','/alertas-sanitarias/9998/pdf')),
            (a.replace("00597","597"),b,c),
            (a+"extra",b,c),(a,"Text before the note "+b,c),
            (a,b,c.replace(NOTE_TAIL,"different market statement")),
        ):
            with self.subTest(case_id=len(changed[0])+len(changed[1])+len(changed[2])),self.assertRaises(ValueError):
                parse_invima(*changed)

    def test_lot_label_and_action_are_not_a_global_event_or_reference(self):
        gr, inv = parse_eof(*eof()), parse_invima(*co())
        for changed in ({"printedLot":"272956"},{"printedProductLabel":GR_NAME},{"actionType":"recall decision"},
                        {"jurisdiction":"GR"},{"productReferenceFromSource":"597"}):
            with self.subTest(changed=changed),self.assertRaises(ValueError):
                compare(gr,{**inv,**changed})
        with self.assertRaises(ValueError):
            compare({**gr,"productReferenceFromSource":"00597"},inv)

    def test_only_reviewed_non_evidence_fields_can_vary_online(self):
        a,b,c = [envelope(x*40+"o1234567890",f) for x,f in
                 [("a","/false"),("b","/el-instituto/informacion-de-planeacion/false"),("c","/false")]]
        self.assertEqual(invima_reviewed_envelope(a),invima_reviewed_envelope(b))
        pin=lambda data: {"bytes":len(data),"sha256":sha256(data).hexdigest()}
        p={**pin(a),"additionalExactCaptures":[pin(b)],"normalizedBody":pin(invima_reviewed_envelope(a))}
        self.assertEqual(verify_invima_html(b,p),"exact")
        with self.assertRaises(ValueError):
            verify_invima_html(c,p)
        self.assertEqual(verify_invima_html(c,p,True),"bounded_render_variant")
        for drift in (c+b'actual changed date', c.replace(b'/false',b'/new-image'), c+c, c.replace(b'S\xc3\xadganos',b'Changed')):
            with self.assertRaises(ValueError):
                verify_invima_html(drift,p,True)
