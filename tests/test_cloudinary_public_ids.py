import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from cloudinary_public_ids import normalize_cloudinary_public_id


class CloudinaryPublicIdTests(unittest.TestCase):
    def test_normalizes_optional_folder_prefix(self):
        public_id = "tribute_photo_abc"
        self.assertEqual(normalize_cloudinary_public_id(public_id), public_id)
        self.assertEqual(normalize_cloudinary_public_id(f"etoile/{public_id}"), public_id)
        self.assertEqual(normalize_cloudinary_public_id(None), None)

    def test_preserves_other_folders(self):
        self.assertEqual(normalize_cloudinary_public_id("other/tribute_photo_abc"), "other/tribute_photo_abc")


if __name__ == "__main__":
    unittest.main()
