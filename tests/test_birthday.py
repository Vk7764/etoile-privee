import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from birthday import advance_birthday_interaction


class BirthdayInteractionTests(unittest.TestCase):
    def test_bite_requires_the_cake_to_be_cut(self):
        with self.assertRaisesRegex(ValueError, "Cut the cake"):
            advance_birthday_interaction(None, "send_bite", "2026-12-23T00:00:00+00:00")

    def test_cake_must_follow_candles(self):
        with self.assertRaisesRegex(ValueError, "Blow out the candles"):
            advance_birthday_interaction(None, "cut_cake", "2026-12-23T00:00:00+00:00")

    def test_cut_and_bite_are_idempotent(self):
        candles_at = "2026-12-23T00:00:00+00:00"
        cut_at = "2026-12-23T00:01:00+00:00"
        bite_at = "2026-12-23T00:02:00+00:00"
        candles = advance_birthday_interaction(None, "blow_candles", candles_at)
        repeated_candles = advance_birthday_interaction(candles, "blow_candles", "later")
        self.assertEqual(repeated_candles["candles_blown_at"], candles_at)

        cut = advance_birthday_interaction(repeated_candles, "cut_cake", cut_at)
        repeated_cut = advance_birthday_interaction(cut, "cut_cake", "later")
        self.assertEqual(repeated_cut["cake_cut_at"], cut_at)

        bite = advance_birthday_interaction(repeated_cut, "send_bite", bite_at)
        repeated_bite = advance_birthday_interaction(bite, "send_bite", "later")
        self.assertEqual(
            repeated_bite,
            {"candles_blown_at": candles_at, "cake_cut_at": cut_at, "bite_sent_at": bite_at},
        )


if __name__ == "__main__":
    unittest.main()
