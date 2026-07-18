#!/usr/bin/env python3
"""Aggregate privacy-minimized social interaction records by topic."""

from __future__ import annotations

import argparse
import csv
from collections import defaultdict
from pathlib import Path
from typing import Iterable


REQUIRED_FIELDS = {"record_id", "topic", "likes", "collects", "comments", "shares"}
WEIGHTS = {"likes": 1.0, "collects": 1.5, "comments": 2.0, "shares": 2.0}


def _number(value: object) -> int:
    try:
        return max(0, int(float(str(value or "0").strip())))
    except ValueError as exc:
        raise ValueError(f"Invalid interaction count: {value!r}") from exc


def aggregate(rows: Iterable[dict[str, str]]) -> list[dict[str, object]]:
    seen_ids: set[str] = set()
    topics: dict[str, dict[str, float]] = defaultdict(
        lambda: {
            "sample_count": 0,
            "total_likes": 0,
            "total_collects": 0,
            "total_comments": 0,
            "total_shares": 0,
            "weighted_interactions": 0.0,
        }
    )

    for row in rows:
        missing = REQUIRED_FIELDS.difference(row)
        if missing:
            raise ValueError(f"Missing fields: {', '.join(sorted(missing))}")
        record_id = row["record_id"].strip()
        topic = row["topic"].strip()
        if not record_id or not topic or record_id in seen_ids:
            continue
        seen_ids.add(record_id)
        values = {field: _number(row[field]) for field in WEIGHTS}
        bucket = topics[topic]
        bucket["sample_count"] += 1
        for field, value in values.items():
            bucket[f"total_{field}"] += value
            bucket["weighted_interactions"] += value * WEIGHTS[field]

    prepared: list[dict[str, object]] = []
    max_average = 0.0
    for topic, bucket in topics.items():
        count = int(bucket["sample_count"])
        average = bucket["weighted_interactions"] / count if count else 0.0
        max_average = max(max_average, average)
        prepared.append(
            {
                "topic": topic,
                "sample_count": count,
                "total_likes": int(bucket["total_likes"]),
                "total_collects": int(bucket["total_collects"]),
                "total_comments": int(bucket["total_comments"]),
                "total_shares": int(bucket["total_shares"]),
                "total_interactions": int(
                    bucket["total_likes"]
                    + bucket["total_collects"]
                    + bucket["total_comments"]
                    + bucket["total_shares"]
                ),
                "avg_weighted_interactions": round(average, 2),
                "relative_heat": 0.0,
            }
        )

    for row in prepared:
        row["relative_heat"] = (
            round(float(row["avg_weighted_interactions"]) / max_average * 100, 2)
            if max_average
            else 0.0
        )
    return sorted(prepared, key=lambda row: (-float(row["relative_heat"]), str(row["topic"])))


def run(input_path: Path, output_path: Path) -> None:
    with input_path.open("r", encoding="utf-8-sig", newline="") as handle:
        result = aggregate(csv.DictReader(handle))
    output_path.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = list(result[0]) if result else [
        "topic",
        "sample_count",
        "total_likes",
        "total_collects",
        "total_comments",
        "total_shares",
        "total_interactions",
        "avg_weighted_interactions",
        "relative_heat",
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
