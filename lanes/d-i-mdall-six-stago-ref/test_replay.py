import json
import os
from pathlib import Path
import unittest

from replay import replay

DATA = json.loads(Path(__file__).with_name("receipt.json").read_text())


class CanadaReferenceTests(unittest.TestCase):
    def test_counts_and_no_duplicate_claims(self):
        records = [r for value in DATA["results"].values() for r in value["records"]]
        self.assertEqual(len(records), 25)
        self.assertEqual(sum(r["result"] == "under issued system" for r in records), 14)
        self.assertEqual(sum("excluded" in r["result"] for r in records), 2)

    def test_t1103_is_historical(self):
        row, = DATA["results"]["T1103"]["records"]
        self.assertEqual((row["licence"], row["result"], row["identifierEnd"]),
                         (20715, "discontinued parent", "2021-10-06"))

    def test_cuvettes_classes_are_parent_only(self):
        rows = DATA["results"]["39430"]["records"]
        self.assertEqual({r["parentClassAsFiled"] for r in rows}, {2, 3})
        self.assertTrue(all(r["parentTypeAsFiled"] == "System" for r in rows))
        self.assertTrue(all("standaloneClass" not in r for r in rows))

    @unittest.skipUnless(os.environ.get("MDALL6_CAPTURES"), "original captures not supplied")
    def test_original_replay(self):
        self.assertEqual(replay(Path(os.environ["MDALL6_CAPTURES"]), DATA["pins"]), DATA)


if __name__ == "__main__":
    unittest.main()
