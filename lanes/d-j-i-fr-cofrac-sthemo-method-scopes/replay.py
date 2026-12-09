"""Replay two independent lab-scope observations from pinned original bytes."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

PIN = {
    "8-3318.pdf": (391880, "741f37df01cd70cc4d5e66002ec9bb61832834821354f3ff15222cb6363014d9"),
    "8-3318-site.pdf": (368414, "90c36df95fd9346d91efcbc1d896a45a74d378c8b0925842db50d1c9dd0c2d50"),
    "8-3367.pdf": (365209, "72261c5ba39cbb77260f64a0dad9216af37e703981d7ae2a15c295879410ad29"),
    "8-3367-site.pdf": (363951, "52a9b572b8a04f4072e937a95b1c7f9e971ba31b29b9b9688c511000f9afee09"),
    "82081078.html": (40799, "ef99647f8ec34ead4e5171d9ff693bcb0e0b3329f4585aec3c1c109a2fdaef7c"),
    "82083246.html": (41645, "bdad0cb35a3cf989929a6655971397e0d044dd527d21fb72480baa27d35b50c0"),
}
PDF = "https://tools.cofrac.fr/annexes/pdet0/"
FACILITY = "https://tools.cofrac.fr/fr/organismes/fiche.php?entite_id="
RIGHTS = "https://www.cofrac.fr/en/legal-notices"
PARIS = {"dossier":"8-3318","site":"AP-HP Hôpital Universitaire Robert-Debré laboratory","city":"Paris","country":"FR","version":23,"published":"2026-10-17","observed":"2026-06-09","precision":"day","event":"Date the laboratory reports putting the named methods into production",
         "reagents":[{"label":"sthemO DDi M","reference":"01234","method":"D-dimer","page":34},{"label":"sthemO PT M","reference":"01218","method":"Prothrombin time","page":35}],"models":["sthemO 201","sthemO 301"],
         "locators":[{"label":"D-dimer method and production date · page 34", "url":PDF+"8-3318_pdc.pdf#page=34"},
                     {"label":"Prothrombin time and production date · page 35","url":PDF+"8-3318_pdc.pdf#page=35"},
                     {"label":"Same scope, site-sorted · pages 32–33","url":PDF+"8-3318_pds.pdf#page=32"},
                     {"label":"Cofrac laboratory entry · Paris","url":FACILITY+"82081078"}]}
NIMES = {"dossier":"8-3367","site":"CHU de Nîmes, Pôle Biologies Pathologie laboratory","city":"Nîmes","country":"FR","version":55,"published":"2026-11-17","observed":"2025-03","precision":"month","event":"Month of equipment changes listed for selected tests",
         "reagents":[],"models":["sthemO 201","sthemO 301"],
         "locators":[{"label":"Methods naming both analyzers and D-dimer comparator · page 23","url":PDF+"8-3367_pdc.pdf#page=23"},
                     {"label":"Selected methods and March 2025 changes · pages 24–25","url":PDF+"8-3367_pdc.pdf#page=24"},
                     {"label":"Same scope, site-sorted · pages 24–26","url":PDF+"8-3367_pds.pdf#page=24"},
                     {"label":"Cofrac laboratory entry · Nîmes","url":FACILITY+"82083246"}]}

def verify(folder):
    text = {}
    for name,(size,hash_) in PIN.items():
        path=folder/name
        raw=path.read_bytes()
        assert len(raw)==size and hashlib.sha256(raw).hexdigest()==hash_
        if name.endswith(".pdf"):
            dossier=name.removesuffix("-site.pdf").removesuffix(".pdf")
            tail="pds" if name.endswith("-site.pdf") else "pdc"
            assert raw==(folder/f"{dossier}-{tail}-recheck.pdf").read_bytes()
            text[name]=subprocess.check_output(["pdftotext","-layout",str(path),"-"],text=True).split("\f")
        else:
            text[name]=raw.decode("utf-8",errors="replace")
    for f,dd,pt in [("8-3318.pdf",34,35),("8-3318-site.pdf",32,33)]:
        pages=text[f]
        assert re.search(r"Detailed scope v\.23",pages[0])
        assert "17/10/2026" in pages[0]
        for p,ref,method in [(dd,"01234",r"D-dimères"),(pt,"01218",r"Temps de Quick")]:
            lines=pages[p-1].splitlines()
            start=next(i for i,s in enumerate(lines) if re.search(method,s))
            row=" ".join(lines[start:start+13])
            assert ref in row and "09/06/2026" in row and re.search(r"sthem[o0] 301 et 201 de stago",row,re.I)
            assert "Werfen" in row
    for f,first,last in [("8-3367.pdf",23,25),("8-3367-site.pdf",24,26)]:
        pages=text[f]
        assert re.search(r"Detailed scope v\.55",pages[0])
        assert "17/11/2026" in pages[0]
        s=" ".join(pages[first-1:last])
        assert all(v in s for v in ("2025/03","MOHHE026","MOHHE011","MOHHE100","MOHHE121"))
        assert re.search(r"sthem[o0] 301 et sthem[o0] 201",s,re.I)
        line=next(x for x in pages[first-1].splitlines() if "D-dimères de fibrine" in x)
        assert "VIDAS 3" in line and not re.search(r"sthem[o0]",line,re.I)
        assert not re.search(r"\b(?:01234|01218|59018|59032)\b",s)
    assert "75019 PARIS" in text["82081078.html"] and "8-3318" in text["82081078.html"]
    assert "30029 NIMES" in text["82083246.html"] and "8-3367" in text["82083246.html"]
    return {"checkedOn":"2026-12-09","sources":[{"filename":k,"bytes":v[0],"sha256":v[1]} for k,v in PIN.items()],
            "rightsNotice":RIGHTS,"republication":"No copies, table extracts, contact details or graphics. Only selected paraphrased observations and links are proposed; separate release review required.",
            "labs":[PARIS,NIMES]}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__); p.add_argument("folder",type=Path); p.add_argument("--output",type=Path,required=True); a=p.parse_args()
    a.output.write_text(json.dumps(verify(a.folder),indent=2,ensure_ascii=False)+"\n")
    print("Two distinct records, both layouts byte verified, and no cross-site reagent inference.")
