"""Validate reviewed local captures; read only, intentionally no automatic refresh."""
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import subprocess
import sys


class Readable(HTMLParser):
    def __init__(self):
        super().__init__()
        self.data = []

    def handle_data(self, text):
        self.data.append(text)


MARKERS = {
    'december.html': ('December 11, 2025', 'entered into exclusive negotiations', 'majority stake',
                      'as a minority investor', 'second quarter of 2026', 'prior regulatory approvals'),
    'archimed.html': ('April 29, 2026', 'the Diagnostics team of global private equity healthcare specialist ARCHIMED',
                      'has purchased alongside', 'held through ARCHIMED’s MED Platform II fund', 'founding Viret family'),
    'caisse.html': ('April 29, 2026', 'minority investor La Caisse', 'has purchased alongside', 'founding Viret family'),
    'stago-april.html': ('Communication of April 29, 2026', 'has chosen to transfer Stago to ARCHIMED', 'minority shareholder'),
    'stago-milestones-fr.html': ('2026 : Changement d’actionnariat', 'ARCHIMED devient actionnaire majoritaire',
                                 'La Caisse actionnaire minoritaire'),
}
DECISION_MARKERS = {
    '1': ('26-DCC-54 du 11 février 2026', '20 janvier 2026', 'le 5 décembre 2025',
          'Med Platform II S.L.P.', 'Archimed – Med Platform II-B FPCI et MPII-COI-Stago',
          'exclusif du groupe Stago'),
    '2': ('L’opération notifiée sous le numéro 25-363 est autorisée.',),
}


def run(src):
    lane = Path(__file__).resolve().parent
    receipt = json.loads((lane / 'source-receipt.json').read_text())
    projection = json.loads((lane / 'observations.json').read_text())
    rows = receipt['reviewed']
    if projection['sources'] != [x['releaseSource'] for x in rows if x['admission'] == 'release-source']:
        raise ValueError('Release source projection differs from reviewed capture receipt')
    if len(rows) != 6 or {x['filename'] for x in rows} != {'decision.pdf', *MARKERS}:
        raise ValueError('Incomplete capture receipt')
    for row in rows:
        filename = row['filename']
        path = src / filename
        raw = path.read_bytes()
        if len(raw) != row['byteLength'] or hashlib.sha256(raw).hexdigest() != row['releaseSource']['sha256']:
            raise ValueError(f'{filename}: original bytes do not match this historical capture')
        if filename == 'decision.pdf':
            parts = [(subprocess.check_output(['pdftotext', '-f', p, '-l', p, str(path), '-']).decode(), m)
                     for p, m in DECISION_MARKERS.items()]
        else:
            parser = Readable()
            parser.feed(raw.decode())
            parts = [(' '.join(parser.data), MARKERS[filename])]
        for text, markers in parts:
            if any(marker not in ' '.join(text.split()) for marker in markers):
                raise ValueError(f'{filename}: source-text markers not found at reviewed scope')
        print(f'{filename}: {len(raw)} bytes and reviewed scope verified')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit('Usage: python -B lanes/b-parent/verify.py LOCAL_CAPTURE_DIRECTORY')
    run(Path(sys.argv[1]))
