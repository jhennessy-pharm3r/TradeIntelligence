"""Verify locally retained publisher originals. Never downloads or republishes PDFs."""
import hashlib
import json
import pathlib
import subprocess
import sys
from xml.etree import ElementTree

HERE = pathlib.Path(__file__).resolve().parent


def run(*args, data=None):
    return subprocess.run(args, check=True, input=data, capture_output=True).stdout


def text(path, first, last, layout="-layout"):
    return run("pdftotext", "-f", str(first), "-l", str(last), layout, str(path), "-")


def contains_in_order(text_value, *tokens):
    cursor = 0
    for token in tokens:
        cursor = text_value.index(token, cursor) + len(token)


def reconcile(originals):
    pins = json.loads((HERE / "source-pins.json").read_text())
    paths = {}
    for row in pins:
        path = originals / row["file"]
        content = path.read_bytes()
        if (len(content), hashlib.sha256(content).hexdigest()) != (row["bytes"], row["sha256"]):
            raise ValueError(f"Unexpected source bytes: {path.name}")
        paths[path.stem] = path
    agenda = " ".join(text(paths["ector-agenda"], 93, 94).decode().split())
    contains_in_order(agenda, "September 28, 2017", "(2) Stago STA Compact Max", "$76,408.00",
                      "$15,000.00", "$91,408.00", "$142,363.00", "Trinity AMAX Destiny")
    cover = " ".join(text(paths["ector-minutes"], 1, 1).decode().split())
    contains_in_order(cover, "November 7, 2017", "REVIEW OF MINUTES", "October 3, 2017")
    raster = run("pdftoppm", "-f", "6", "-l", "6", "-r", "180", "-singlefile", "-png",
                 str(paths["ector-minutes"]))
    minutes = " ".join(run("tesseract", "stdin", "stdout", data=raster).decode().split())
    contains_in_order(minutes, "CER: Stago Coagulation Analyzers", "motion to approve the",
                      "Stago Coagulation Analyzers as recommended", "The motion carried.")

    for key, page in (("windom-jan", 19), ("windom-feb", 23), ("windom-mar", 21)):
        raw = text(paths[key], page, page)
        assert b"FY 2026" in raw and b"CAPITAL ASSET ACQUISITIONS" in raw
        line, = [s for s in raw.decode().splitlines() if "STA Compact Max Piercing" in s]
        contains_in_order(line, "STA Compact Max Piercing-Anticoagulation Equip",
                          "Diagnostica Stago", "36,927")
        table = ElementTree.fromstring(text(paths[key], page, page, "-bbox-layout"))
        words = list(table.findall(".//{*}word"))
        nov, = [w for w in words if w.text == "November"]
        dec, = [w for w in words if w.text == "December"]
        value, = [w for w in words if w.text == "36,927"]
        assert float(nov.attrib["xMin"]) < float(value.attrib["xMin"])
        assert float(value.attrib["xMax"]) < float(dec.attrib["xMin"])
    return {"publisher_pdfs_verified": len(paths), "ector_board_actions": 1,
            "ector_proposed_devices": 2, "ector_board_action_total_usd": 91408,
            "windom_statement_rows": 3, "windom_distinct_fy_rows": 1,
            "windom_reported_acquisition_line_usd": 36927, "runtime_admissions": 0}


if __name__ == "__main__":
    print(json.dumps(reconcile(pathlib.Path(sys.argv[1])), sort_keys=True))
