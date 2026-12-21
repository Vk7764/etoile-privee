import hashlib
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from cloudinary_signing import cloudinary_signature, cloudinary_string_to_sign


class CloudinarySignatureTests(unittest.TestCase):
    def test_exact_signed_upload_parameter_string(self):
        params = {
            "timestamp": 1700000000,
            "public_id": "tribute_photo_abc",
            "overwrite": "false",
            "folder": "etoile",
            "allowed_formats": "jpg,png,webp",
        }
        expected = (
            "allowed_formats=jpg,png,webp&folder=etoile&overwrite=false&"
            "public_id=tribute_photo_abc&timestamp=1700000000"
        )
        self.assertEqual(cloudinary_string_to_sign(params), expected)
        self.assertEqual(
            cloudinary_signature(params, ""),
            hashlib.sha1(expected.encode("utf-8")).hexdigest(),
        )


if __name__ == "__main__":
    unittest.main()
