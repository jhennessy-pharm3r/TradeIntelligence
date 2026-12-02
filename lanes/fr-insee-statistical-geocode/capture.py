"""Fetch tracked HTTP ranges for replay, not the national Parquet snapshot."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from urllib.request import Request, urlopen

from replay import HERE, NATIONAL, validate_ranges

if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("output", type=Path, help="New private local directory; do not commit captures")
    args = a.parse_args()
    metadata = json.loads((HERE / "receipt.json").read_text())["source"]
    entries = json.loads((HERE / "ranges.json").read_text())["ranges"]
    validate_ranges(entries)
    output = args.output
    output.mkdir(mode=0o700)
    url, version = metadata["versionedFile"], metadata["etag"]
    for item in entries:
        start, end, n = (item[k] for k in ("start", "end", "bytes"))
        with urlopen(Request(url, headers={
            "Range": f"bytes={start}-{end}", "If-Match": version,
            "Accept-Encoding": "identity", "Cache-Control": "no-cache",
        }), timeout=30) as r:
            if (r.geturl() != url or r.status != 206 or r.headers.get("ETag") != version or
                    r.headers.get("Content-Range") != f"bytes {start}-{end}/{NATIONAL}" or
                    r.headers.get("Content-Length") != str(n)):
                raise ValueError("HTTP snapshot or range no longer matches; do not read a full file")
            b = r.read(n + 1)
        if len(b) != n or sha256(b).hexdigest() != item["sha256"]:
            raise ValueError("Exact publisher range changed; do not substitute a new version")
        (output / f"{start}-{end}.bin").write_bytes(b)
    print(f"{len(entries)} scoped ranges resolved; no national archive download")
