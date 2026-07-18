import csv
import importlib.util
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def load_module(name: str, relative_path: str):
    path = ROOT / relative_path
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class SocialAggregationTests(unittest.TestCase):
    def test_aggregates_weighted_interactions_by_topic(self):
        module = load_module("aggregate_social_signals", "scripts/aggregate_social_signals.py")
        rows = [
            {"record_id": "a", "topic": "culture", "likes": "10", "collects": "2", "comments": "1", "shares": "1"},
            {"record_id": "b", "topic": "culture", "likes": "4", "collects": "0", "comments": "0", "shares": "0"},
            {"record_id": "c", "topic": "ingredient", "likes": "8", "collects": "2", "comments": "0", "shares": "0"},
        ]
        result = module.aggregate(rows)
        by_topic = {row["topic"]: row for row in result}
        self.assertEqual(by_topic["culture"]["sample_count"], 2)
        self.assertEqual(by_topic["culture"]["total_interactions"], 18)
        self.assertAlmostEqual(by_topic["culture"]["avg_weighted_interactions"], 10.5)
        self.assertEqual(max(row["relative_heat"] for row in result), 100.0)

    def test_rejects_duplicate_record_ids(self):
        module = load_module("aggregate_social_signals_dup", "scripts/aggregate_social_signals.py")
        rows = [
            {"record_id": "a", "topic": "culture", "likes": "1", "collects": "0", "comments": "0", "shares": "0"},
            {"record_id": "a", "topic": "culture", "likes": "9", "collects": "0", "comments": "0", "shares": "0"},
        ]
        result = module.aggregate(rows)
        self.assertEqual(result[0]["sample_count"], 1)
        self.assertEqual(result[0]["total_likes"], 1)


class ReviewClassificationTests(unittest.TestCase):
    def test_multilabel_classification_and_rating_sentiment(self):
        module = load_module("classify_review_signals", "scripts/classify_review_signals.py")
        rows = [
            {"review_id": "1", "platform": "demo", "rating": "5", "comment_text": "新口味，小包装适合分享"},
            {"review_id": "2", "platform": "demo", "rating": "2", "comment_text": "太甜太腻"},
        ]
        result = module.summarize(rows)
        by_theme = {row["theme"]: row for row in result}
        self.assertEqual(by_theme["新口味/尝鲜"]["matched_reviews"], 1)
        self.assertEqual(by_theme["便携/分享"]["positive"], 1)
        self.assertEqual(by_theme["甜腻/负担"]["negative"], 1)
        self.assertEqual(by_theme["甜腻/负担"]["share_of_valid_reviews"], 50.0)
        self.assertNotIn("包装/易碎", by_theme)
        self.assertNotIn("破损/易碎", by_theme)

    def test_cli_writes_aggregate_without_comment_text(self):
        module = load_module("classify_review_signals_cli", "scripts/classify_review_signals.py")
        with tempfile.TemporaryDirectory() as temp_dir:
            output = Path(temp_dir) / "out.csv"
            module.run(ROOT / "examples" / "synthetic_ecommerce_reviews.csv", output)
            with output.open("r", encoding="utf-8-sig", newline="") as handle:
                rows = list(csv.DictReader(handle))
            self.assertTrue(rows)
            self.assertNotIn("comment_text", rows[0])


if __name__ == "__main__":
    unittest.main()
