"""Replay a bounded historical name search without exporting workbook cells."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

import openpyxl

RECEIPT = Path(__file__).with_name("receipt.json")


def fold(value):
    return value.casefold() if isinstance(value, str) else ""


def inventory(values, fields, literal, title):
    values = iter(values)
    if next(values)[0] != title:
        raise ValueError("unexpected workbook title")
    header = next(values)
    if any(header.count(field) != 1 for field in fields):
        raise ValueError("search column missing or duplicated")
    indexes = [header.index(field) for field in fields]
    rows = matched = 0
    for row in values:
        rows += 1
        matched += any(literal in fold(row[i]) for i in indexes)
    return rows, matched


def replay(directory):
    receipt = json.loads(RECEIPT.read_text())
    results = []
    for source in receipt["files"]:
        path = directory / source["name"]
        body = path.read_bytes()
        if (len(body), hashlib.sha256(body).hexdigest()) != (source["bytes"], source["sha256"]):
            raise ValueError(f"reviewed bytes differ: {path.name}")
        with ZipFile(path) as archive:
            if archive.testzip() is not None:
                raise ValueError(f"CRC failure: {path.name}")
        workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
        try:
            if workbook.sheetnames != [source["sheet"]] or source["headerRow"] != 2:
                raise ValueError(f"unexpected sheet layout: {path.name}")
            rows, matched = inventory(
                workbook[source["sheet"]].values,
                receipt["fields"],
                receipt["literal"],
                source["title"],
            )
        finally:
            workbook.close()
        if (rows, matched) != (source["rows"], source["matchedRows"]):
            raise ValueError(f"witness counts differ: {path.name}")
        results.append({"file": path.name, "rows": rows, "literalMatchRows": matched})
    return results


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("originals", type=Path)
    print(json.dumps(replay(cli.parse_args().originals), indent=2))
