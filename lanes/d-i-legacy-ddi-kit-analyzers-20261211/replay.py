"""Verify exact, historical analyzer references without republishing the filed PDF."""
from hashlib import sha256
from html import unescape
from pathlib import Path
import json
import re
import subprocess
import sys
import tempfile


def replay(root):
    pins = json.loads(Path(__file__).with_name("source-pins.json").read_text())
    for p in pins:
        blob = (root / p["file"]).read_bytes()
        assert (len(blob), sha256(blob).hexdigest()) == (p["bytes"], p["sha256"]), p["file"]
    pdf = next(p for p in pins if "physicalPdfPage" in p)
    assert pdf["file"] == "K964728.pdf" and pdf["physicalPdfPage"] == 4
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp) / "indications"
        subprocess.run(
            ["pdftoppm", "-f", "4", "-l", "4", "-singlefile", "-r", "180", "-png", root / pdf["file"], png],
            check=True,
        )
        text = subprocess.check_output(["tesseract", png.with_suffix(".png"), "stdout"], text=True)
    ocr = " ".join(text.upper().replace("®", "").split())
    assert "INDICATIONS FOR USE" in ocr
    assert re.search(r"DIAGNOSTICA STAGO, FRANCE: STA FULL-SIZE MODEL, K942117; STA COMPACT MODEL, K961579", ocr)
    originals = (
        ("K942117", "STA AUTOMATED MULTI-PARAMETRIC ANALYZER", "02/01/1995", "1995-02-01"),
        ("K961579", "STA COMPACT AUTOMATED MULTI-PARAMETRIC ANALYZER", "07/10/1996", "1996-07-10"),
    )
    names = []
    for key, name, print_date, iso_date in originals:
        doc = (root / (key + ".html")).read_text(errors="replace")
        visible = " ".join(unescape(re.sub(r"<[^>]*>", " ", doc)).split())
        assert "510(k) Number " + key in visible
        assert "Device Name " + name in visible
        assert "Decision Date " + print_date in visible
        names.append({"decision": key, "nameAsFiled": name, "decisionDate": iso_date})
    return {"kitDecision":"K964728", "physicalPdfPage":4, "historicalAnalyzerDecisions":names,
            "currentCompatibilityVerified":False, "newCanonicalFindings":0}


if __name__ == "__main__":
    print(json.dumps(replay(Path(sys.argv[1])), sort_keys=True))
