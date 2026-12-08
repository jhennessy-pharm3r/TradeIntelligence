"""Verify two independently captured Taiwan FDA alert sections; no personal data output."""
import hashlib
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path


class PlainText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.data = []

    def handle_data(self, value):
        self.data.append(value)


def section(raw, reuse):
    parser = PlainText()
    parser.feed(raw.decode("utf-8-sig"))
    text = " ".join(" ".join(parser.data).split())
    expression = (r"為利各界廣為利用網站資料.*?四、使用本授權提供之資料與素材.{0,100}"
                  if reuse else r"發布日期.{0,30}維護日期.*?廠商聯繫資訊")
    hits = re.findall(expression, text)
    assert len(hits) == 1
    return hits[0]


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def replay(root, receipt):
    for row in receipt["sources"]:
        name = row["file"]
        a, b = (location.joinpath(name).read_bytes() for location in (root, root / "repeat"))
        assert [sha(a), sha(b)] == row["captures_sha256"]
        assert [len(a), len(b)] == row["captures_bytes"]
        x, y = (section(s, name == "reuse.html") for s in (a, b))
        assert x == y and sha(x.encode()) == row["normalized_section_sha256"]
        if name == "reuse.html":
            assert "政府資料開放授權條款-第1版" in x
            continue
        key = re.search(r"UDI-DI 00662 (?P<lots>\d{6}, \d{6}) (?P<udi>\d{14})", x)
        assert key and key["lots"].split(", ") == row["lots"] and key["udi"] == "03607450006629"
        assert "029598" in x and "成信新貿易股份有限公司" in x
        date = re.search(r"發布日期：(\d{4}-\d\d-\d\d) \| 維護日期：(\d{4}-\d\d-\d\d)", x)
        assert list(date.groups()) == [row["published"], row["maintained"]]
        action = x.split("國內矯正措施", 1)[1]
        count = re.search(r"批號數量共 (\d+) 個", action)
        assert count and int(count[1]) == row["affected_units_imported_total"]
        if row["action"] == "information_update":
            assert all(t in action for t in ("115 年 3 月 24 日", "115 年 3 月 31 日", "無需進行回收"))
            assert "其餘原文警訊所述受影響批號：國內未進口" in x
        else:
            assert all(t in action for t in ("114 年 9 月 12 日", "停止使用", "確認客戶已無庫存"))
        print(row["notice"], row["lots"], row["affected_units_imported_total"], row["action"])


if __name__ == "__main__":
    replay(Path(sys.argv[1]), json.loads(Path(__file__).with_name("receipt.json").read_text()))
