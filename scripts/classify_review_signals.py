#!/usr/bin/env python3
"""Classify review text into transparent, multi-label consumer-signal themes."""

from __future__ import annotations

import argparse
import csv
from pathlib import Path
from typing import Iterable


THEMES = {
    "甜腻/负担": ("太甜", "甜腻", "太腻", "不腻", "低甜", "负担"),
    "新口味/尝鲜": ("新口味", "新品", "限定", "尝鲜", "多口味"),
    "破损/易碎": ("破损", "碎了", "碎裂", "压坏", "全碎"),
    "便携/分享": ("小包装", "便携", "随身", "办公室", "分享", "独立装"),
    "价格/性价比": ("价格", "贵", "便宜", "划算", "性价比"),
    "礼盒/礼赠": ("礼盒", "送人", "送礼", "颜值", "伴手礼"),
    "品牌/复购": ("品牌", "经典", "回购", "复购", "一直买"),
    "奶香/浓郁": ("奶香", "乳香", "浓郁", "奶味"),
    "酸甜/清爽": ("酸甜", "清爽", "解腻", "果酸", "饭后"),
}


def _sentiment(rating: str) -> str:
    try:
        score = float(rating)
    except ValueError:
        return "unknown"
    if score >= 4:
        return "positive"
    if score <= 2:
        return "negative"
    return "neutral"


def summarize(rows: Iterable[dict[str, str]]) -> list[dict[str, object]]:
    unique: dict[str, dict[str, str]] = {}
    for row in rows:
        review_id = row.get("review_id", "").strip()
        text = row.get("comment_text", "").strip()
        if review_id and text and review_id not in unique:
            unique[review_id] = row

    counts = {
        theme: {"matched_reviews": 0, "positive": 0, "neutral": 0, "negative": 0, "unknown": 0}
        for theme in THEMES
    }
    valid_ids: set[str] = set()
    for review_id, row in unique.items():
        text = row["comment_text"]
        matched = [theme for theme, terms in THEMES.items() if any(term in text for term in terms)]
        if not matched:
            continue
        valid_ids.add(review_id)
        sentiment = _sentiment(row.get("rating", ""))
        for theme in matched:
            counts[theme]["matched_reviews"] += 1
            counts[theme][sentiment] += 1

    denominator = len(valid_ids)
    result = []
    for theme, values in counts.items():
        if not values["matched_reviews"]:
            continue
        result.append(
            {
                "theme": theme,
                "matched_reviews": values["matched_reviews"],
                "share_of_valid_reviews": round(values["matched_reviews"] / denominator * 100, 2),
                "positive": values["positive"],
                "neutral": values["neutral"],
                "negative": values["negative"],
                "unknown": values["unknown"],
            }
        )
    return sorted(result, key=lambda row: (-int(row["matched_reviews"]), str(row["theme"])))


def run(input_path: Path, output_path: Path) -> None:
    with input_path.open("r", encoding="utf-8-sig", newline="") as handle:
        result = summarize(csv.DictReader(handle))
    output_path.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = [
        "theme",
        "matched_reviews",
        "share_of_valid_reviews",
        "positive",
        "neutral",
        "negative",
        "unknown",
    ]
    with output_path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(result)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    run(args.input, args.output)


if __name__ == "__main__":
    main()
