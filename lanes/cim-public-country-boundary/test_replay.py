import unittest
from copy import deepcopy

import replay


class ReplayTests(unittest.TestCase):
    def test_france_requires_complete_discriminating_tuple(self):
        france = dict(ADM0_A3="FRA", ADM0_ISO="FRA", ISO_A2="-99", ISO_A2_EH="FR", WB_A2="FR")
        self.assertEqual(replay.reviewed_country(france), "FR")
        for key in france:
            with self.subTest(key=key), self.assertRaises(ValueError):
                replay.reviewed_country({**france, key: "-1"})
        with self.assertRaisesRegex(ValueError, "Ambiguous"):
            replay.reviewed_country({**france, "ISO_A2": "US"})
        self.assertIsNone(replay.reviewed_country(dict(ADM0_A3="GUF", ADM0_ISO="GUF", ISO_A2="GF",
                                                       ISO_A2_EH="GF", WB_A2="GF")))

    def test_native_ring_grouping_preserves_hole_and_detached_polygon(self):
        exterior = [(0, 0), (0, 10), (10, 10), (10, 0), (0, 0)]
        hole = [(2, 2), (8, 2), (8, 8), (2, 8), (2, 2)]
        island = [(20, 20), (20, 22), (22, 22), (22, 20), (20, 20)]
        result = replay.group_shapefile_rings([exterior, hole, island])
        self.assertEqual(result["type"], "MultiPolygon")
        self.assertEqual([[len(r) for r in p] for p in result["coordinates"]], [[5, 5], [5]])
        self.assertGreater(replay.signed_area(result["coordinates"][0][0]), 0)
        self.assertLess(replay.signed_area(result["coordinates"][0][1]), 0)
        with self.assertRaisesRegex(ValueError, "hole parent"):
            replay.group_shapefile_rings([island, hole])

    def test_rejects_open_invalid_or_world_spanning_rings(self):
        base = [[0, 0], [0, 10], [10, 10], [10, 0], [0, 0]]
        for point in ([5, 91], [181, 5], [False, 1], [179, 10]):
            ring = deepcopy(base)
            ring[1] = point
            if point[0] == 179:
                ring[2] = [-10, 2]
            with self.subTest(point=point), self.assertRaises(ValueError):
                replay.ring_shape(ring, True)
        with self.assertRaisesRegex(ValueError, "open"):
            replay.ring_shape(base[:-1], True)


if __name__ == "__main__":
    unittest.main()
