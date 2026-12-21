import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from cloudinary_media import (
    cloudinary_resource_query,
    get_cloudinary_video_duration,
    normalize_cloudinary_public_id,
)


class CloudinaryMediaTests(unittest.TestCase):
    def test_normalizes_optional_folder_prefix(self):
        public_id = "tribute_photo_abc"
        self.assertEqual(normalize_cloudinary_public_id(public_id), public_id)
        self.assertEqual(normalize_cloudinary_public_id(f"etoile/{public_id}"), public_id)
        self.assertEqual(normalize_cloudinary_public_id(None), None)

    def test_preserves_other_folders(self):
        self.assertEqual(normalize_cloudinary_public_id("other/tribute_photo_abc"), "other/tribute_photo_abc")

    def test_requests_video_metadata_and_reads_both_duration_fields(self):
        self.assertEqual(cloudinary_resource_query("video"), {"media_metadata": "true"})
        self.assertEqual(cloudinary_resource_query("image"), {})
        self.assertEqual(get_cloudinary_video_duration({"duration": 10.25}), 10.25)
        self.assertEqual(get_cloudinary_video_duration({"video_duration": 10.25}), 10.25)
        self.assertEqual(get_cloudinary_video_duration({"duration": 0, "video_duration": 10.25}), 0)
        self.assertIsNone(get_cloudinary_video_duration({}))


if __name__ == "__main__":
    unittest.main()
