"""Run with python -m unittest discover -s tests -p test_site_index.py."""
import importlib.util
import re
import unittest
from pathlib import Path


root = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("site_index", root / "scripts" / "build-site-search.py")
index = importlib.util.module_from_spec(spec)
spec.loader.exec_module(index)


class SiteIndexTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = index.build()
        cls.by_url = {item["href"]: item for item in cls.rows}

    def test_generated_output_current(self):
        self.assertEqual(index.render(self.rows), index.read("site-search-index.js"))

    def test_unique_local_resources(self):
        self.assertEqual(len(self.rows), len(self.by_url))
        for row in self.rows:
            self.assertEqual(set(row), {"title", "href", "kind", "description", "keywords"})
            self.assertIn(row["kind"], {"Tool", "Template", "Training", "Video", "Reference", "Decision"})
            self.assertTrue(row["title"] and row["description"])
            self.assertRegex(row["href"], r"^[a-zA-Z0-9][\w./-]*(?:#[\w-]+)?$")
            self.assertNotIn("..", row["href"])

    def test_document_links_not_just_the_library(self):
        for template in index.templates(index.read("templates.html")):
            self.assertEqual(self.by_url["templates.html#" + template["id"]]["kind"], "Template")
            if template.get("builder"):
                self.assertEqual(self.by_url[template["builder"]["href"]]["kind"], "Tool")
        for acronym in ("IGCE", "PWS", "QASP"):
            builders = [r for r in self.rows if r["title"].startswith(acronym + " Builder")]
            self.assertEqual(len(builders), 1)
            if acronym != "IGCE":
                self.assertTrue(builders[0]["href"].endswith("#" + acronym.lower()))
        self.assertTrue(any(u.endswith("#option") for u in self.by_url))

    def test_catalog_and_aliases(self):
        for url in ("preflight.html", "igce-101-for-requiring-activities.html",
                    "gao-decisions.html", "far-comparator.html", "far-historian.html",
                    "far-overhaul.html", "federal-register.html"):
            self.assertIn(url, self.by_url)
        self.assertIn("exercise an option", self.by_url["options.html"]["keywords"])
        self.assertIn("sole source", self.by_url["far-part6-competition.html"]["keywords"])
        for number in re.findall(r'data-title="Episode (\d+):', index.read("shorts.html")):
            self.assertEqual(self.by_url[f"shorts.html#ep{int(number)}"]["kind"], "Video")

    def test_template_input_is_data_only(self):
        literal = r"var TEMPLATES = [{id:'test', name:'Officer\'s example: test'}];"
        self.assertEqual(index.templates(literal)[0]["name"], "Officer's example: test")
        with self.assertRaises(ValueError):
            index.templates("var TEMPLATES = [{id: compute()}];")


if __name__ == "__main__":
    unittest.main()
