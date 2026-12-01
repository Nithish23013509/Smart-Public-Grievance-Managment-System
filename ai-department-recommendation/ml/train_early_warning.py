import argparse
import csv
import json
import tempfile
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

import numpy as np
import xgboost as xgb
from sklearn.metrics import average_precision_score, precision_recall_fscore_support

from early_warning import DEFAULT_MODEL_PATH, SCORE_THRESHOLD, feature_matrix, surge_threshold


WEEK = timedelta(days=7)
HISTORY = 4 * WEEK


def read_counts(path):
    groups = defaultdict(dict)
    coverage = set()
    with path.open(newline="", encoding="utf-8-sig") as source:
        reader = csv.DictReader(source)
        required = {"window_start", "window_end", "date", "district_id", "category_id", "count"}
        if not required.issubset(reader.fieldnames or ()):
            raise ValueError("Expected the daily-count CSV export from the Early Warnings dashboard.")

        for row in reader:
            start = date.fromisoformat(row["window_start"])
            end = date.fromisoformat(row["window_end"])
            day = date.fromisoformat(row["date"])
            group = (int(row["district_id"]), int(row["category_id"]))
            count = int(row["count"])
            if not start <= day < end or min(group) <= 0 or count < 0 or day in groups[group]:
                raise ValueError(f"Invalid or duplicate daily count on CSV row {reader.line_num}.")
            coverage.add((start, end))
            groups[group][day] = count

    if len(coverage) != 1:
        raise ValueError("The CSV must contain daily counts for a single observation window.")
    start, end = coverage.pop()
    return start, end, groups


def build_windows(start, end, groups):
    windows = []
    cutoff = end - WEEK
    while cutoff - HISTORY >= start:
        rows = []
        for counts in groups.values():
            weekly = [
                sum(counts.get(cutoff - HISTORY + timedelta(days=offset + day), 0) for day in range(7))
                for offset in range(0, 35, 7)
            ]
            historical, future = weekly[:4], weekly[4]
            if sum(historical):
                rows.append((historical, int(future >= surge_threshold(historical))))
        windows.append(rows)
        cutoff -= WEEK
    return windows[::-1]


def make_dataset(rows):
    weeks, labels = zip(*rows)
    labels = np.asarray(labels)
    matrix = feature_matrix(weeks)
    matrix.set_label(labels)
    return matrix, labels


def metrics(labels, predictions):
    precision, recall, f1, _ = precision_recall_fscore_support(
        labels, predictions, average="binary", zero_division=0
    )
    return {"precision": float(precision), "recall": float(recall), "f1": float(f1)}


def train(input_path, output_path):
    windows = build_windows(*read_counts(input_path))
    if len(windows) < 6:
        raise ValueError("Training requires at least 70 days of complaint history.")
    holdout = max(2, len(windows) // 5)
    train_rows = [row for window in windows[:-holdout] for row in window]
    test_rows = [row for window in windows[-holdout:] for row in window]
    if any({label for _, label in rows} != {0, 1} for rows in (train_rows, test_rows)):
        raise ValueError("Training and holdout periods must both contain surge and non-surge examples.")

    train_matrix, _ = make_dataset(train_rows)
    test_matrix, test_labels = make_dataset(test_rows)
    model = xgb.train({
        "objective": "binary:logistic",
        "max_depth": 3,
        "eta": 0.1,
        "tree_method": "hist",
        "seed": 42,
        "nthread": 2,
    }, train_matrix, num_boost_round=100)
    scores = model.predict(test_matrix)
    persistence = [weeks[-1] >= surge_threshold(weeks) for weeks, _ in test_rows]
    print(json.dumps({
        "training_examples": len(train_rows),
        "holdout_examples": len(test_rows),
        "holdout_surge_rate": float(test_labels.mean()),
        "score_threshold": SCORE_THRESHOLD,
        "xgboost": {**metrics(test_labels, scores >= SCORE_THRESHOLD),
                    "average_precision": float(average_precision_score(test_labels, scores))},
        "previous_week_baseline": metrics(test_labels, persistence),
    }, indent=2))

    model.set_attr(forecast_target="weekly_surge_v1")
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output_path.parent) as directory:
        temporary_path = Path(directory) / output_path.name
        model.save_model(temporary_path)
        temporary_path.replace(output_path)


def main():
    parser = argparse.ArgumentParser(description="Train the seven-day complaint surge model.")
    parser.add_argument("daily_counts", type=Path, help="CSV exported from the Early Warnings dashboard")
    parser.add_argument("--output", type=Path, default=DEFAULT_MODEL_PATH)
    args = parser.parse_args()
    if args.output.suffix != ".ubj":
        parser.error("--output must use the .ubj model extension")
    try:
        train(args.daily_counts, args.output)
    except (OSError, ValueError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
