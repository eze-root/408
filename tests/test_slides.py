"""Tests for the 4:3 classroom presentation web app builder."""
import json
import re
import tempfile
import unittest
from pathlib import Path

from scripts.build_slides import build_os_deck, build_slides

REPO_ROOT = Path(__file__).resolve().parents[1]


class SlideAppTests(unittest.TestCase):
    def test_os_deck_contains_all_216_questions_with_explanations(self) -> None:
        assets: set[str] = set()
        deck = build_os_deck(assets)
        subject = deck["subject"]
        self.assertEqual(subject["id"], "os")
        self.assertEqual(subject["questionCount"], 216)
        self.assertEqual(subject["choiceCount"], 180)
        self.assertEqual(subject["essayCount"], 36)
        self.assertEqual(subject["years"], list(range(2009, 2027)))
        self.assertEqual(len(deck["topics"]), 7)
        self.assertEqual(sum(t["count"] for t in deck["topics"]), 216)

        valid_topics = {t["id"] for t in deck["topics"]}
        for q in deck["questions"]:
            with self.subTest(qid=q["id"]):
                self.assertIn(q["topic"], valid_topics)
                self.assertTrue(q["stemHtml"].strip())
                self.assertTrue(q["answerHtml"].strip())
                self.assertGreater(q["score"], 0)
                if q["type"] == "choice":
                    self.assertEqual(q["score"], 2)
                    self.assertIn(q["choice"], ("A", "B", "C", "D"))
                    self.assertEqual(len(q["options"]), 4)
                else:
                    self.assertIsNone(q["choice"])
                    self.assertEqual(q["options"], [])

                fragments = [q["stemHtml"], q["answerHtml"], *(o["html"] for o in q["options"])]
                for frag in fragments:
                    self.assertNotIn("@@", frag)
                    self.assertNotIn("![", frag)
                    self.assertNotIn("```", frag)
                    stripped_math = re.sub(r'data-math="[^"]*"', "", frag)
                    self.assertNotIn("$", stripped_math)

    def test_build_slides_outputs_self_contained_static_app(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "slides"
            summary = build_slides(out)
            self.assertEqual(summary["questions"], 216)
            self.assertGreaterEqual(summary["assets"], 10)

            for required in (
                "index.html",
                "app.css",
                "app.js",
                "data/deck-index.json",
                "data/os-deck.json",
                "assets/brand/favicon.svg",
                "vendor/katex/katex.min.css",
                "vendor/katex/katex.min.js",
            ):
                self.assertTrue((out / required).is_file(), f"Missing {required}")

            html = (out / "index.html").read_text(encoding="utf-8")
            self.assertIn('href="../"', html)
            self.assertNotIn("cdn.jsdelivr", html)
            self.assertNotIn("unpkg.com", html)

            deck = json.loads((out / "data/os-deck.json").read_text(encoding="utf-8"))
            for q in deck["questions"]:
                for match in re.findall(r'src="(assets/[^"]+)"', q["stemHtml"] + q["answerHtml"]):
                    self.assertTrue((out / match).is_file(), f"Missing copied asset {match}")


if __name__ == "__main__":
    unittest.main()
