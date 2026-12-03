import copy
import unittest

from replay import normalize_case_rows


def sample(geometry, object_id):
    return {
        "geometryType": geometry,
        "features": [{"attributes": {
            "OBJECTID": object_id, "ApplicationNumber": "2059", "PlanningAuthority": "Wicklow County Council",
            "ApplicationStatus": "APPLICATION FINALISED", "Decision": "CONDITIONAL",
            "DevelopmentAddress": "IDA Business Park , Southern Cross Road , Irishtown",
            "ReceivedDate": 1579824000000, "DecisionDate": 1583884800000,
            "GrantDate": 1591747200000, "ExpiryDate": 1749427200000,
        }}],
    }


class CaseProjectionTest(unittest.TestCase):
    def setUp(self):
        self.point = sample("esriGeometryPoint", 374335)
        self.polygon = sample("esriGeometryPolygon", 497956)

    def test_two_layers_one_case(self):
        result = normalize_case_rows(self.point, self.polygon)
        self.assertEqual(result["ApplicationNumber"], "2059")
        self.assertNotIn("OBJECTID", result)
        self.assertNotEqual(result["DecisionDate"], result["GrantDate"])

    def test_duplicate_layer_row_is_not_silently_deduped(self):
        self.point["features"].append(copy.deepcopy(self.point["features"][0]))
        with self.assertRaisesRegex(ValueError, "expected one match"):
            normalize_case_rows(self.point, self.polygon)

    def test_duplicate_case_number_in_other_county_is_held(self):
        self.point["features"][0]["attributes"]["PlanningAuthority"] = "Mayo County Council"
        with self.assertRaisesRegex(ValueError, "exact application scope"):
            normalize_case_rows(self.point, self.polygon)

    def test_discrepant_layer_dates_fail_closed(self):
        self.polygon["features"][0]["attributes"]["GrantDate"] = 1591833600000
        with self.assertRaisesRegex(ValueError, "facts disagree"):
            normalize_case_rows(self.point, self.polygon)

    def test_geometry_is_not_admitted(self):
        self.point["features"][0]["geometry"] = {"x": 10, "y": 50}
        with self.assertRaisesRegex(ValueError, "unexpected geometry"):
            normalize_case_rows(self.point, self.polygon)


if __name__ == "__main__":
    unittest.main()
