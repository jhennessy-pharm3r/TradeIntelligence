import unittest
from replay import verify_failure

class AccessClassTest(unittest.TestCase):
    def test_failure_never_supported_as_original(self):
        e="HTTP/1.1 200 Connection established\nHTTP/2 503\n"
        verify_failure(e,b"No",503,2)
        for h,b in ((e,b"%PDF-"),(e.replace("503","200"),b"No"),(e,b"x")):
            with self.assertRaises(ValueError):
                verify_failure(h,b,503,2)
