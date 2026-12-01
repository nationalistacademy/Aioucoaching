import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from agents import _extract_json
from common import ALLOWED_MODELS, safe_filename


class AgentHelpersTest(unittest.TestCase):
    def test_model_allowlist_contains_only_requested_free_models(self):
        self.assertEqual(ALLOWED_MODELS, {"gemini-3.8-flash", "gemini-3.5-flash-lite"})

    def test_filename_is_safe_and_unicode_friendly(self):
        self.assertEqual(safe_filename("BS English / Unit 1"), "bs-english-unit-1")
        self.assertTrue(safe_filename("اردو ادب"))

    def test_extract_plain_json(self):
        self.assertEqual(_extract_json('{"questions": []}'), {"questions": []})

    def test_extract_fenced_json(self):
        fenced = chr(96) * 3 + 'json' + chr(10) + '{"ok": true}' + chr(10) + chr(96) * 3
        self.assertEqual(_extract_json(fenced), {"ok": True})

    def test_rejects_non_json(self):
        with self.assertRaises(ValueError):
            _extract_json("No JSON returned")


if __name__ == "__main__":
    unittest.main()
