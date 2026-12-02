from hashlib import sha256
import unittest

from replay import (CITY, ESTABLISHMENT, IMPORTER, LAYOUT, LEGAL, RECEIPT, SITE, Word,
                    boundaries, extract_row, verify, verify_footer, verify_header)


def words(text, x, y):
    return [Word(x + i, y, 9, w) for i, w in enumerate(text.split())]


SOURCE = RECEIPT["sources"][0]
LAY = LAYOUT[92]


def footer(page=4, day="30-06-2025"):
    return words(f"Decisions of 92 Meeting of MDB ( {day}) Page {page} of 227", 75, 733)


def fixture(legal=LEGAL, site=SITE, where=CITY, importer=IMPORTER,
            key=ESTABLISHMENT, extra=(), identifiers=("10001", "10002")):
    roles = [*words(importer, 55, 64), *words(key, 55, 142),
             *words("Legal Manufacturer:", 167, 64), *words(legal, 167, 76),
             *words("Manufacturing Site:", 167, 112), *words(site, 167, 124),
             *words(where+".", 167, 136)]
    return [*words("6.", 32, 64), *words("7.", 32, 320), *roles,
            *[Word(377, 222+i*10, 9, v) for i, v in enumerate(identifiers)], *extra]


class DataScopeTests(unittest.TestCase):
    def test_exact_row_projects_roles_not_identifiers_or_neighbour_cells(self):
        # Both x bounds and physical y bounds are required; below, one adjacent
        # row and one rotated overlay look like evidence but must not be joined.
        f = fixture(extra=[*words("Legal Manufacturer: Fixture", 167, 322),
                           Word(197, 130, 22, "overlay"),
                           Word(380, 325, 9, "10003")])
        p = extract_row(f, SOURCE, LAY, 6, *boundaries(f, LAY)[6])
        self.assertEqual(p, RECEIPT["observations"][0])
        self.assertIsNone(p["site_country_as_reported"])
        self.assertNotIn("10001", str(p))
        self.assertNotIn("10002", str(p))
        self.assertNotIn("10003", str(p))

    def test_changed_names_ambiguous_cells_or_bad_identifier_controls_reject(self):
        for change in (dict(legal=SITE), dict(site=LEGAL), dict(key="ELI-99999"), dict(where="Other"),
                       dict(importer="M/s Martin Dow Marker Specialities (Pvt) Ltd."),
                       dict(identifiers=("10001",)), dict(identifiers=("10001", "10001")),
                       dict(extra=[*words("Manufacturing Site:", 167, 165)])):
            f = fixture(**change)
            with self.subTest(change=change), self.assertRaises(ValueError):
                extract_row(f, SOURCE, LAY, 6, *boundaries(f, LAY)[6])

    def test_july_split_rows_cannot_borrow_site_from_other_row(self):
        july = RECEIPT["sources"][1]
        layout = LAYOUT[93]
        def row(number, y, marker):
            return [*words(f"{number}.", 55, y), *words(IMPORTER, 96, y), *words(ESTABLISHMENT, 96, y+14),
                    *words("Legal Manufacturer:", 203, y), *words(LEGAL, 203, y+15),
                    *words("Manufacturing Site:", 203, y+35), *words(SITE+" "+CITY, 203, y+50),
                    Word(352, y+60, 10, marker)]
        ws = [*row(20, 280, "10001"), *row(21, 555, "10002")]
        spans = boundaries(ws, layout)
        self.assertEqual([extract_row(ws, july, layout, i, *spans[i])["row"] for i in (20, 21)], [20, 21])
        missing_later_city = [w for w in ws if not (w.content == CITY and w.y > 555)]
        with self.assertRaises(ValueError):
            extract_row(missing_later_city, july, layout, 21, *spans[21])

    def test_missing_or_ambiguous_physical_rows_fail(self):
        for f in (fixture(extra=[Word(32, 190, 9, "6.")]),
                  [w for w in fixture() if w.content != "7."]):
            with self.assertRaises(ValueError):
                boundaries(f, LAY)

    def test_exact_agenda_and_footer_date_separate_from_row_identity(self):
        title = words("Item No. III(a): REGISTRATION/ENLISTMENT OF MEDICAL DEVICES FOR IMPORT.", 76, 39)
        headings = words("Importer Name Manufacturer Details", 55, 79)
        verify_header(footer()+title+headings, SOURCE)
        with self.assertRaisesRegex(ValueError, "date"):
            verify_footer(footer(day="30-07-2025"), SOURCE, 4)
        with self.assertRaisesRegex(ValueError, "Physical page"):
            verify_footer(footer(page=7), SOURCE, 4)
        with self.assertRaisesRegex(ValueError, "item title"):
            verify_header(footer()+headings, SOURCE)
        with self.assertRaisesRegex(ValueError, "column headings"):
            verify_header(footer()+title, SOURCE)

    def test_same_length_changed_original_never_passes(self):
        raw = b"%PDF-reference"
        source = {**SOURCE, "bytes": len(raw), "sha256": sha256(raw).hexdigest()}
        verify(raw, source)
        with self.assertRaisesRegex(ValueError, "Changed/non-PDF"):
            verify(raw[:-1]+b"!", source)


if __name__ == "__main__":
    unittest.main()
