from pathlib import Path
import tempfile
import unittest

from replay import DOI, PINS, paper, planned, replay, uk

UK = ('IRAS ID 284810 REC reference 21/NW/0162 Sponsor organisation The University of Portsmouth '
      'Date of REC Opinion 14 Jun 2021 Thrombosis clinics at Guy’s and St Thomas’ Hospital '
      'Summary of Results: St Genesia REC name')
PLANNED = ('Bewilligungs-Phase Thrombin-Generation ST-Genesia '
           'ST Genesia® (STG, Stago, Asnières-sur-Seine, France) TRUFFLE 2 Studie')
PAPER = ("<PubmedArticle><MedlineCitation><PMID>40961717</PMID><Article>"
         "<ArticleTitle>Studying ST-Genesia</ArticleTitle>"
         "<Abstract><AbstractText>A single-center cross-sectional study used ST-Genesia.</AbstractText></Abstract>"
         "<Affiliation>Bern University Hospital, Bern, Switzerland</Affiliation>"
         "<Affiliation>University of Ottawa</Affiliation>"
         "<ArticleDate DateType='Electronic'><Year>2025</Year><Month>09</Month><Day>10</Day></ArticleDate>"
         f"</Article></MedlineCitation><ArticleId IdType='doi'>{DOI}</ArticleId></PubmedArticle>")


class Boundaries(unittest.TestCase):
    def test_uk_instrument_must_be_in_results(self):
        good = uk(UK)
        self.assertEqual(good['key'], '284810')
        self.assertIn('analyzer site and product reference not established', good['instrumentScope'])
        with self.assertRaisesRegex(ValueError, 'result-summary'):
            uk(UK.replace('St Genesia REC name', 'REC name St Genesia'))

    def test_scoped_swiss_protocol_and_similar_heading(self):
        self.assertEqual(planned(PLANNED)['stageAsDisplayed'], 'Bewilligungs-Phase')
        with self.assertRaisesRegex(ValueError, 'planning-stage'):
            planned(PLANNED.replace('Bewilligungs-Phase', 'Abgeschlossen'))

    def test_paper_affiliations_do_not_become_study_sites(self):
        row = paper(PAPER.encode())
        self.assertEqual(len(row['namedAffiliations']), 2)
        self.assertNotIn('sites', row)
        self.assertIn('single-center', row['reportedStudyDesign'])
        with self.assertRaisesRegex(ValueError, 'identifiers'):
            paper(PAPER.replace(DOI, '10.1000/wrong').encode())

    def test_raw_source_drift_fails_closed(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp)
            for name in PINS:
                (path / name).write_bytes(b'different')
            with self.assertRaisesRegex(ValueError, 'requalify'):
                replay(path)
