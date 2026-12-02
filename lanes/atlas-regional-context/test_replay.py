import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('regional_context_replay', Path(__file__).with_name('replay.py'))
replay = importlib.util.module_from_spec(spec)
spec.loader.exec_module(replay)

class ContextReplayControls(unittest.TestCase):
    def test_digest_checked_before_any_archive_replay(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)
            (path / (replay.SOURCES['river'][0] + '.zip')).write_bytes(b'not the original')
            with self.assertRaisesRegex(ValueError,'length and SHA'):
                replay.load_rows(path,'river')

    def test_area_reference_and_line_position_rejected_on_unexpected_schema(self):
        lake={'properties':{'scalerank':0},'geometry':{'type':'LineString','coordinates':[[3,4],[4,4]]}}
        with self.assertRaisesRegex(ValueError,'Unexpected lake shape'): replay.project([lake],'lake')
        river={'properties':{'scalerank':1},'geometry':{'type':'LineString','coordinates':[[181,4],[182,4]]}}
        with self.assertRaisesRegex(ValueError,'Unexpected CRS'): replay.project([river],'river')

    def test_publisher_rank_and_named_region_filters_are_deterministic(self):
        geometry={'type':'LineString','coordinates':[[3,4],[4,4]]}
        kept={'properties':{'scalerank':4,'name_en':'Seine'},'geometry':geometry}
        excluded={'properties':{'scalerank':4,'name_en':'Other'},'geometry':geometry}
        self.assertEqual(replay.project([kept,excluded],'river'),[['Seine',[[[3,4],[4,4]]]]])

if __name__=='__main__':
    unittest.main()
