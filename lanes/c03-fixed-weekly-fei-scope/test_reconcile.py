import io
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from reconcile import replay, scan, sources

HERE = Path(__file__).resolve().parent


def fixture(*rows):
    header = ["FEI_NUMBER", "REG_KEY", "ADDRESS_TYPE_ID", *[f"F{i}" for i in range(12)]]
    return io.StringIO("\n".join("|".join(row) for row in (header, *rows)) + "\n", newline="")


class ScopeTest(unittest.TestCase):
    def test_exact_keys_and_non_f_rows_do_not_add_identities(self):
        p = [""] * 12
        raw = fixture(["101","300","F",*p], ["101","300","U",*p],
                      ["1010","300","F",*p], ["301","306","F",*p,""],
                      ["3010","307","U",*p,"unscoped"])
        counts, held, tiers = scan(raw, ({"101"},{"301"},{"701"}))
        self.assertEqual(counts, {"logical_nonblank_rows":5, "aligned_exact_field_rows_screened":4,
                                  "extra_empty_trailing_field_aligned":1})
        self.assertEqual(len(held),1)
        self.assertEqual(held[0]["scoped_exact_numeric_token_hits"],0)
        self.assertFalse(held[0]["admitted"])
        selected = tiers["selected_historical_manufacturer"]
        self.assertEqual(selected["distinct_exact_fei_registration_keys"],1)
        self.assertEqual(selected["filed_f_address_rows"],1)
        self.assertEqual(selected["other_address_fei_registration_keys_also_in_f_address_rows"],1)
        self.assertEqual(tiers["candidate_prior_check"]["distinct_exact_fei_registration_keys"],1)
        self.assertEqual(tiers["candidate_previously_omitted"]["distinct_exact_fei_registration_keys"],0)

    def test_scoped_token_in_width_held_row_fails_closed(self):
        for value in ("101", "302", "701", "artifact-701.0"):
            with self.assertRaisesRegex(ValueError, "Width-held row"):
                scan(fixture(["999","808","F",*([""]*12),value]), ({"101"},{"302"},{"701"}))

    def test_wrong_archive_is_rejected_before_any_parse(self):
        with TemporaryDirectory() as folder:
            fake = Path(folder) / "Registration.zip"
            fake.write_bytes(b"synthetic fixture, not a real archive")
            with self.assertRaisesRegex(ValueError, "Changed Registration archive bytes"):
                replay(fake, sources())

    @unittest.skipUnless(os.getenv("C03_FIXED_REGISTRATION"), "Use already cached exact public FDA archive")
    def test_exact_original_reconstructs_frozen_counts(self):
        self.assertEqual(replay(Path(os.environ["C03_FIXED_REGISTRATION"]),sources()),
                         json.loads((HERE / "receipt.json").read_text()))
