import importlib.util
import tempfile
import unittest
from pathlib import Path
import xml.etree.ElementTree as ET

spec=importlib.util.spec_from_file_location('lemgo_replay',Path(__file__).with_name('replay.py'))
r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)

class ControlTests(unittest.TestCase):
    def test_fails_closed_at_an_unknown_kind_or_missing_roster(self):
        with self.assertRaisesRegex(ValueError,'Unexpected WFS set'):
            r.source_polygons(f'<wfs:FeatureCollection xmlns:wfs="{r.WFS[1:-1]}" numberReturned="unknown"/>'.encode())

    def test_no_duplicate_envelope_timestamps(self):
        with self.assertRaisesRegex(ValueError,'single server'):
            r.normalized_window(b'<FeatureCollection timeStamp="x"><row timeStamp="y"/></FeatureCollection>')

    def test_unclosed_or_axis_swap_rejected(self):
        parsed=ET.fromstring(f'<g:exterior xmlns:g="{r.GML[1:-1]}"><g:LinearRing><g:posList>5764000 493000 5764100 493200 5764200 493300 5764000 493000</g:posList></g:LinearRing></g:exterior>')
        with self.assertRaisesRegex(ValueError,'wrong CRS/axis'):r.ring(parsed)

    def test_expected_length_before_parser(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'original';p.write_bytes(b'new')
            with self.assertRaisesRegex(ValueError,'Unexpected original length'):r.original(p,r.CAPABILITY)

if __name__=='__main__':unittest.main()
