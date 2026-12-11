"""Verify exact historical commercial references and role boundaries in two originals."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
from subprocess import check_output

NEO_PIN = "7aeaa80ffc4629048a0018740871f1ecaabedc7d3be573eaa12b54df5463a46b"
FDA_PIN = "d83ec3c3c2d574c925097563bf383e1e40314560126161f4af1d72edceffba53"
URL = "https://ifu.stago.com/fileadmin/user_upload/notices/Notices_Reactifs/0116302201904/EN_STA-NEOPTIMAL%235%2310%2320_20190430.pdf"


def replay(folder):
    pins = {"neo-a.pdf": NEO_PIN, "neo-b.pdf": NEO_PIN, "K211485.pdf": FDA_PIN}
    for name, pin in pins.items():
        if sha256((folder / name).read_bytes()).hexdigest() != pin:
            raise ValueError(f"unexpected original: {name}")

    def pg(name, i):
        return check_output(["pdftotext", "-f", str(i), "-l", str(i), "-layout",
                             str(folder / name), "-"], text=True)

    ifu = pg("neo-a.pdf", 1)
    assert re.findall(r"\(REF (0116[345])\)", ifu) == ["01163", "01164", "01165"]
    assert "thromboplastin reagents from rabbit brain" in ifu
    assert any("sodium azide" in ln and "as a preservative" in ln for ln in ifu.splitlines())
    assert all(id_ in ifu for id_ in ("00797", "00801"))
    assert "April 2019" in ifu
    fda = pg("K211485.pdf", 2)
    fda_text = " ".join(fda.split()).lower()
    assert all(ref not in fda_text for ref in ("01163", "01164", "01165"))
    assert "in human citrated plasma" in fda_text and all(f"neoptimal {n}" in fda_text for n in (5, 10))
    return {
        "manufacturerIfu": {"url": URL, "printedRevision": "April 2019 English rev. 2",
                            "pdfPage": 1, "bytes": 68184,
                            "historicalRefs": ["01163", "01164", "01165"],
                            "historicalRoles": {"rabbitDerivedThromboplastin": "reagent component",
                                                "sodiumAzide": "preservative"},
                            "separatelyRequiredAccessories": ["00797", "00801"]},
        "fdaReview": {"decision": "K211485", "pdfPage": 2,
                      "namedSizes": [5, 10], "literalRefsPrintedOnPage": [],
                      "humanPlasmaRole": "test specimen"},
        "pins": pins, "currentFormulaVerified": False, "shipmentOrPermitVerified": False,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures", type=Path)
    print(json.dumps(replay(parser.parse_args().captures), indent=2, sort_keys=True))
