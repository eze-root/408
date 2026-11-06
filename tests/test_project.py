import ast
import unittest
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[1]


class ProjectScaffoldTests(unittest.TestCase):
    def test_sphinx_configuration_is_valid_python(self) -> None:
        conf_path = REPO_ROOT / "source/conf.py"
        ast.parse(conf_path.read_text(encoding="utf-8"))

    def test_navigation_targets_exist(self) -> None:
        for relative_path in [
            "source/lectures/index.md",
            "source/labs/index.md",
            "source/assignments/index.md",
            "source/resources/index.md",
            "source/about.md",
        ]:
            self.assertTrue((REPO_ROOT / relative_path).is_file(), relative_path)

    def test_site_author_is_eze_root(self) -> None:
        conf_path = REPO_ROOT / "source/conf.py"
        tree = ast.parse(conf_path.read_text(encoding="utf-8"))
        values = {
            target.id: ast.literal_eval(node.value)
            for node in tree.body
            if isinstance(node, ast.Assign)
            for target in node.targets
            if isinstance(target, ast.Name) and target.id == "author"
        }
        self.assertEqual(values["author"], "eze-root")

    def test_brand_assets_exist(self) -> None:
        for relative_path in [
            "source/_static/logo.svg",
            "source/_static/favicon.svg",
        ]:
            self.assertTrue((REPO_ROOT / relative_path).is_file(), relative_path)
        self.assertNotIn("408 LAB", (REPO_ROOT / "source/_static/logo.svg").read_text(encoding="utf-8"))

    def test_reader_pages_have_consistent_frontmatter_and_no_stale_notices(self) -> None:
        pages = [
            path for path in (REPO_ROOT / "source").rglob("*.md")
            if "_static" not in path.parts
        ]
        self.assertGreaterEqual(len(pages), 14)
        for path in pages:
            text = path.read_text(encoding="utf-8")
            with self.subTest(page=str(path.relative_to(REPO_ROOT))):
                self.assertTrue(text.startswith("---\n"), "Missing YAML frontmatter")
                frontmatter = text.split("---\n", 2)[1]
                self.assertIn("title:", frontmatter)
                self.assertIn("date:", frontmatter)
                self.assertIn('author: "eze-root"', frontmatter)
                self.assertIn("tags:", frontmatter)
                for stale in ("本站未提供配套答案", "本地未找到", "10 分钟课程介绍讲稿"):
                    self.assertNotIn(stale, text)
        self.assertFalse((REPO_ROOT / "source/resources/tutoring-plan.md").exists())
        self.assertTrue((REPO_ROOT / "docs/reviews/archive/2026-10-29-tutoring-plan.md").is_file())


if __name__ == "__main__":
    unittest.main()
