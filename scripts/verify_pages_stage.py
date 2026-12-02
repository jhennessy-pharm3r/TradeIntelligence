"""Fail-closed verifier for the reviewed Pages demo artifact."""
import hashlib
import json
import re
import sys
from pathlib import Path

SOURCE = 'e653d0410c18857fc1bc3a01b7e609b04b94352c'
RELEASE = 'integrated-2026-12-02-1c67106a88e6'
MANIFEST = 'd98b7e34ddbdfed0426d774433845f5743a7c69c6921753b7aca304bf47d9915'
BASE_ASSETS = {'index.html', 'data/release.json'}
AUX = {'deployment.json', 'build-manifest.json', '.nojekyll'}
ASSET_NAME = re.compile(r'assets/index-[A-Za-z0-9_-]+\.(?:css|js)')

def sha(b):
    return hashlib.sha256(b).hexdigest()

def verify(root, manifest_sha=MANIFEST):
    """Return the manifest only if files, deployment identity, and hashes reconcile."""
    root = Path(root)
    found = set()
    for p in root.rglob('*'):
        path = p.relative_to(root).as_posix()
        if p.relative_to(root).parts[0] == '.git':
            continue  # Actions checkout metadata is never copied into the artifact
        if p.is_symlink() or (not p.is_file() and not p.is_dir()):
            raise ValueError(f'Unexpected file kind: {path}')
        if p.is_file():
            found.add(path)
    marker = json.loads((root / 'deployment.json').read_bytes())
    expected = {'channel':'public-demo','source_commit': SOURCE,'demonstration_release': RELEASE,'build_manifest_sha256':manifest_sha}
    if marker != expected and marker != {**expected,'deployment_request':'publishing-source-confirmed'}:
        raise ValueError('Unmatched deployment marker or unapproved deployment metadata')
    raw = (root / 'build-manifest.json').read_bytes()
    if sha(raw) != manifest_sha:
        raise ValueError('Manifest hash mismatch')
    m = json.loads(raw)
    if set(m) != {'releaseId','algorithm','assets'} or m['algorithm'] != 'sha256' or m['releaseId'] != RELEASE:
        raise ValueError('Unexpected manifest identity/schema')
    assets = set(m['assets'])
    derived = assets - BASE_ASSETS
    if not BASE_ASSETS <= assets or len(derived) != 2 or not all(ASSET_NAME.fullmatch(p) for p in derived) or {Path(p).suffix for p in derived} != {'.js','.css'}:
        raise ValueError('Unexpected asset list')
    if found != assets | AUX:
        raise ValueError('Staged file inventory differs from approved assets')
    for name, v in m['assets'].items():
        b = (root / name).read_bytes()
        if len(b) != v['bytes'] or sha(b) != v['sha256']:
            raise ValueError(f'Asset integrity check failed: {name}')
    if json.loads((root / 'data/release.json').read_bytes())['releaseId'] != RELEASE:
        raise ValueError('Evidence data identifies a different release')
    return m

if __name__ == '__main__':
    stage, dest = map(Path, sys.argv[1:])
    manifest = verify(stage)
    dest.mkdir(exist_ok=False)
    for name in sorted(set(manifest['assets']) | AUX):
        p = dest / name
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes((stage / name).read_bytes())
    verify(dest)
    print(f'Packaged {manifest["releaseId"]} ({len(manifest["assets"])} verified app assets)')
