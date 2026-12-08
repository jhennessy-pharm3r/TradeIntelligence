"""Replay the narrowly scoped TFDA register/device projection from official ZIP exports."""
import argparse
import collections
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import zipfile

HERE = Path(__file__).parent
DATE = "2026/12/08"
NAMED = re.compile(r"DIAGNOSTICA STAGO(?: S\.A\.S\.)?", re.I)
REGISTER_FIELDS = dict(
    licence="許可證字號", cancellation="註銷狀態", cancellationDate="註銷日期",
    expiryAsPrinted="有效日期", issuedAsPrinted="發證日期", changedAsPrinted="異動日期",
    product="英文品名", specification="醫器規格", applicant="申請商名稱",
    applicantBusinessId="申請商統一編號", manufacturer="製造商名稱",
    manufacturerAddressAsPrinted="製造廠廠址", manufacturerCountry="製造廠國別",
    qsd="製造許可登錄編號", reviewDocumentId="通關簽審文件編號"
)
DEVICE_FIELDS = dict(licence="許可證字號（類型）", entityCode="UDI發碼機構",
                     basicDi="基本DI", model="型號", chineseProduct="產品中文品名")


def scoped(root, name, member, basekey, keep, fields):
    with zipfile.ZipFile(root / name) as z, z.open(member) as b:
        source = csv.DictReader(io.TextIOWrapper(b, encoding="utf-8-sig", newline=""))
        rows = []
        total = 0
        for ordinal, row in enumerate(source, 1):
            total += 1
            if keep(row[basekey].strip()):
                rows.append(dict(ordinal=ordinal, **{k: row[v] for k, v in fields.items()}))
        return rows, total


def project(root):
    register, reg_count = scoped(root, "register.zip", "68_2.csv", "製造商名稱",
                                  NAMED.fullmatch, REGISTER_FIELDS)
    groups = collections.defaultdict(list)
    for r in register:
        groups[r["licence"]].append(r)
    devices, dev_count = scoped(root, "tudid.zip", "197_2.csv", "許可證字號（類型）",
                                groups.__contains__, DEVICE_FIELDS)
    assert all({r["cancellation"] for r in g} in ({""},{"已註銷"}) for g in groups.values())
    dkeys = {(d["licence"], d["basicDi"]) for d in devices}
    assert len(dkeys) == len(devices) and all(re.fullmatch(r"\d{14}", d["basicDi"]) for d in devices)
    links = {d["licence"] for d in devices}
    exact = groups["衛部醫器輸字第029598號"]
    di = [d for d in devices if d["basicDi"] == "03607450006629"]
    assert {v["ordinal"] for v in exact} == {66676,66677}
    assert {v["manufacturerCountry"] for v in exact} == {"FR"}
    assert {v["applicantBusinessId"] for v in exact} == {"86940208"}
    assert {v["qsd"] for v in exact} == {"","QSD4951"}
    assert len(di) == 1 and di[0]["licence"] == exact[0]["licence"] and di[0]["model"] == "00662"
    summary = dict(
        registerUniverse=reg_count, tudidUniverse=dev_count, registerRows=len(register),
        licenceKeys=len(groups), cancelled=sum(g[0]["cancellation"] == "已註銷" for g in groups.values()),
        cancellationBlank=sum(not g[0]["cancellation"] for g in groups.values()),
        blankAndDateNotPast=sum(not g[0]["cancellation"] and any(r["expiryAsPrinted"]>=DATE for r in g) for g in groups.values()),
        udiPairs=len(dkeys), linkedLicenceKeys=len(links), unlinkedLicenceKeys=len(set(groups)-links),
    )
    return summary, dict(registry=register, products=devices)


def pinned(root):
    out=[]
    for n,member in (("register.zip","68_2.csv"),("tudid.zip","197_2.csv")):
        f=root / n
        with f.open("rb") as source:
            h=hashlib.file_digest(source,"sha256").hexdigest()
        with zipfile.ZipFile(f) as z, z.open(member) as source:
            member_sha=hashlib.file_digest(source,"sha256").hexdigest()
        out.append(dict(file=n, member=member, bytes=f.stat().st_size, sha256=h, member_sha256=member_sha))
    return out


def serial(body):
    dump = lambda value: json.dumps(value, ensure_ascii=False, separators=(",",":"), sort_keys=True)
    return "{\n" + ",\n".join("  "+dump(k)+": [\n" + ",\n".join("    "+dump(row) for row in body[k])+"\n  ]" for k in sorted(body)) + "\n}\n"


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("capture", type=Path)
    p.add_argument("--write", action="store_true")
    args=p.parse_args()
    summary, data=project(args.capture)
    receipts=pinned(args.capture)
    digest=hashlib.sha256(serial(data).encode()).hexdigest()
    expected=dict(capturedOn="2026-12-08", summary=summary, sources=receipts, projectionSha256=digest)
    if args.write:
        (HERE/"receipt.json").write_text(json.dumps(expected,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        (HERE/"source-projection.json").write_text(serial(data),encoding="utf-8")
    else:
        assert expected==json.loads((HERE/"receipt.json").read_text())
        assert serial(data)==(HERE/"source-projection.json").read_text()
    print(summary)
