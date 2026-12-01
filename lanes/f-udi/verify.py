"""Fail closed on changes to the six original UDI source captures; no runtime fetch."""
import argparse
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path


class Text(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []

    def handle_data(self, value):
        self.parts.append(value)


SNAPSHOT = "Displaying the eCFR in effect on 11/27/2026."
MARKERS = {
    "dated-801.20.html": (SNAPSHOT, "Label to bear a unique device identifier",
                         "Every device package shall bear a UDI", "Exceptions to the general rule"),
    "dated-830.3.html": (SNAPSHOT, "Labeler means:", "without any subsequent replacement",
                       "name of, and contact information", "fixed quantity of a particular version"),
    "dated-830.300.html": (SNAPSHOT, "Devices subject to device identification data submission requirements",
                          "for each version or model required to bear", "Voluntary submission of information", "Exclusions"),
    "fda-udi-basics.html": ("identifies the labeler and the specific version or model", "does not include the production identifier"),
    "fda-udi-exceptions.html": ("general exceptions", "FDA Decisions"),
    "fda-udi-timing.html": ("consumer health products", "GUDID submission", "does not intend to enforce"),
}


def verify(path: Path):
    receipt = json.loads(Path(__file__).with_name("source-receipt.json").read_text())
    entries = receipt["sources"]
    if len(entries) != len(MARKERS) or {e["file"] for e in entries} != set(MARKERS):
        raise ValueError("Reviewed source inventory differs")
    if receipt["snapshotDate"] != "2026-11-27":
        raise ValueError("Unexpected snapshot")
    for row in entries:
        name = row["file"]
        blob = (path / name).read_bytes()
        if len(blob) != row["bytes"] or hashlib.sha256(blob).hexdigest() != row["sha256"]:
            raise ValueError(f"{name}: original bytes differ from reviewed capture")
        parser = Text()
        parser.feed(blob.decode("utf-8"))
        text = " ".join(" ".join(parser.parts).split()).casefold()
        if any(mark.casefold() not in text for mark in MARKERS[name]):
            raise ValueError(f"{name}: expected source scope marker absent")
        print(f"{name}: verified original bytes and scope")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    verify(parser.parse_args().directory)
