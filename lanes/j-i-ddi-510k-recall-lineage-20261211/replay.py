"""Replay the exact FDA recall-to-510(k) and AccessGUDID links from local originals."""
from hashlib import sha256
from html import unescape
from pathlib import Path
import json
import re
import sys

K = r"K[0-9]{6}"
THREE = ["K141144", "K162227", "K964728"]
DECISIONS = {
    "K141144": ("STA LIATEST D-DI", "Diagnostica Stago", "09/03/2014"),
    "K162227": ("STA® - Liatest® D-Di", "Diagnostica Stago", "12/10/2016"),
    "K964728": ("STA-LIATEST D-DI TEST KIT", "American Bioproducts Co.", "06/26/1997"),
}


def plain(fragment):
    return " ".join(unescape(re.sub(r"<[^>]+>", " ", fragment)).split())


def after(text, pattern, end):
    part = re.search(pattern + r"(.*?)" + end, text, re.I | re.S)
    assert part, pattern
    return part[1]


def replay(originals):
    pins = json.loads(Path(__file__).with_name("source-pins.json").read_text())
    pages = {}
    for entry in pins:
        name = entry["file"]
        content = (originals / name).read_bytes()
        assert (len(content), sha256(content).hexdigest()) == (entry["bytes"], entry["sha256"]), name
        pages[name] = content.decode("utf-8", errors="replace")

    d = {}
    for cfres, result, expected in (
        ("ddi-fda.html", "Z-0205-2026", THREE),
        ("ddi-fda-2026.html", "Z-1585-2026", ["K162227"]),
    ):
        doc = pages[cfres]
        row = after(doc, r"<th[^>]*>510\(K\)Number</th>\s*<td[^>]*>", "</td>")
        links = re.findall(r'cfPMN/pmn\.cfm\?ID=(' + K + r')"[^>]*>(' + K + r")</a>", row, re.I)
        assert links == [(key, key) for key in expected]
        visible = plain(doc)
        assert "Recall Number " + result in visible
        assert "00515" in visible and "03607450005158" in visible
        d[result] = expected

    label = pages["gudid-03607450005158.html"]
    assert "Version or Model: 00515" in plain(label)
    assert "Primary DI Number: 03607450005158" in plain(label)
    premarket = after(label, r"<h3>FDA Premarket Submission</h3>", "</table>")
    assert re.findall(K, plain(premarket)) == THREE

    for key, (name, applicant, date) in DECISIONS.items():
        page = plain(pages[key + ".html"])
        for excerpt in ("510(k) Number " + key, "Device Name " + name,
                        "Applicant " + applicant, "Decision Date " + date, "Decision Substantially Equivalent (SESE)"):
            assert excerpt in page, (key, excerpt)

    reverse = {}
    for key, expected in (("K141144", ["216040"]), ("K162227", ["218462"]), ("K964728", [])):
        search = pages["search-" + key + ".html"]
        actual = re.findall(r'res\.cfm\?id=(\d+)', search, re.I)
        assert sorted(set(actual)) == expected
        assert ("1 result found" if expected else "No records were found") in plain(search)
        reverse[key] = expected
    return {
        "reference": "00515",
        "primary_di": "03607450005158",
        "fda_recall_detail_links": d,
        "label_submitter_510k_keys": THREE,
        "fda_filtered_recall_ids": reverse,
        "fda_decisions_verified": len(DECISIONS),
        "new_lot_or_trade_claims": 0,
    }


if __name__ == "__main__":
    print(json.dumps(replay(Path(sys.argv[1])), sort_keys=True))
