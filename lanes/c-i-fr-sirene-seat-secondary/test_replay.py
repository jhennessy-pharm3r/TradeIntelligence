import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from replay import SCOPES, SEAT, SECONDARY, build, frozen_discovery, project


def fixture(key):
    flag, city, creation, *_ = SCOPES[key]
    return {"total_results": 1, "total_pages": 1, "page": 1, "results": [{
        "siren": "305151409", "nom_raison_sociale": "DIAGNOSTICA STAGO", "statut_diffusion": "O",
        "siege": {"siret": SEAT}, "matching_etablissements": [{
            "siret": key, "est_siege": flag, "libelle_commune": city, "date_creation": creation,
            "statut_diffusion_etablissement": "O", "address": "not exported", "latitude": 1,
            "date_debut_activite": "1999-01-01", "etat_administratif": "not exported",
        }],
    }]}


class ExactPublicRegistry(unittest.TestCase):
    def test_registry_states_municipalities_and_creation_are_not_operations(self):
        a, b = (project(k,fixture(k)) for k in (SEAT,SECONDARY))
        self.assertEqual([a["registryType"],b["registryType"]],["registered_seat","secondary_establishment"])
        self.assertEqual([a["registryCreationDate"],b["registryCreationDate"]],["2014-04-14","2003-12-01"])
        self.assertEqual([a["registryMunicipalityAsFiled"],b["registryMunicipalityAsFiled"]],
                         ["ASNIERES-SUR-SEINE","SAINT-OUEN-L'AUMONE"])
        for r in (a,b):
            self.assertEqual(set(r),{"siret","nic","siren","legalNameAsFiled","registryType",
                                    "registryMunicipalityAsFiled","registryCreationDate"})
            self.assertEqual(r["siren"],"305151409")

    def test_secondary_lookup_does_not_promote_outer_seat_or_same_company_wrong_row(self):
        with self.assertRaises(ValueError):
            project(SECONDARY,fixture(SEAT))
        p=fixture(SECONDARY)
        p["results"][0]["matching_etablissements"]=[]
        with self.assertRaises(ValueError):
            project(SECONDARY,p)
        p=fixture(SEAT)
        p["results"][0]["matching_etablissements"].append(fixture(SEAT)["results"][0]["matching_etablissements"][0])
        with self.assertRaises(ValueError):
            project(SEAT,p)
        with self.assertRaises(ValueError):
            project("30515140900128",fixture(SEAT))

    def test_diffusion_substitution_type_city_and_date_fail_closed(self):
        for field,value in (("est_siege",True),("statut_diffusion_etablissement","N"),
                            ("libelle_commune","ASNIERES-SUR-SEINE"),("date_creation","1999-01-01")):
            with self.subTest(field=field), self.assertRaises(ValueError):
                p=fixture(SECONDARY)
                p["results"][0]["matching_etablissements"][0][field]=value
                project(SECONDARY,p)
        p=fixture(SEAT)
        p["results"][0]["siren"]="111111111"
        with self.assertRaises(ValueError):
            project(SEAT,p)

    def test_discovery_pin_rejects_seed_only_synthetic_substitution(self):
        with self.assertRaisesRegex(ValueError,"frozen facility"):
            frozen_discovery(b'{"facilities":[{"evidence_class":"seed"}]}')

    @unittest.skipUnless(os.getenv("SIRENE_NEW_ORIGINALS") and os.getenv("SIRENE_NEW_LEGACY"),
                         "exact originals and the readonly legacy discovery pin not supplied")
    def test_exact_source_replay_and_modified_bytes(self):
        legacy=Path(os.environ["SIRENE_NEW_LEGACY"]).read_bytes()
        originals=Path(os.environ["SIRENE_NEW_ORIGINALS"])
        value=build(legacy,originals)
        exact=(json.dumps(value,ensure_ascii=False,indent=2)+"\n").encode()
        self.assertEqual(exact,Path(__file__).with_name("receipt.json").read_bytes())
        self.assertEqual(len(value["priorScopeExclusion"]["earlierSirets"]),3)
        self.assertFalse(set(SCOPES) & set(value["priorScopeExclusion"]["earlierSirets"]))
        with TemporaryDirectory() as folder:
            temp=Path(folder)
            swapped=(originals/(SECONDARY+".json")).read_bytes()
            (temp/(SEAT+".json")).write_bytes(swapped)
            with self.assertRaisesRegex(ValueError,"unreviewed official original"):
                build(legacy,temp)
