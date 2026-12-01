import os
from functools import lru_cache
from pathlib import Path

from flask import Blueprint, current_app, jsonify, request


FEATURES = ["week_4", "week_3", "week_2", "week_1", "weekly_mean", "recent_change"]
DEFAULT_MODEL_PATH = Path(__file__).with_name("early_warning_model.ubj")
SCORE_THRESHOLD = 0.65

early_warning_api = Blueprint("early_warning", __name__)


def feature_row(weeks):
    return [*weeks, sum(weeks) / 4, weeks[-1] - sum(weeks[:3]) / 3]


def surge_threshold(weeks):
    return max(3, (3 * sum(weeks) + 7) // 8)


def feature_matrix(weekly_counts):
    import numpy as np
    import xgboost as xgb

    rows = np.asarray([feature_row(weeks) for weeks in weekly_counts], dtype=np.float32)
    return xgb.DMatrix(rows, feature_names=FEATURES, nthread=2)


@lru_cache(maxsize=1)
def load_model(path):
    import xgboost as xgb

    model = xgb.Booster(params={"nthread": 1})
    model.load_model(path)
    if model.feature_names != FEATURES or model.attr("forecast_target") != "weekly_surge_v1":
        raise ValueError("Incompatible early warning model")
    return model


@early_warning_api.post("/early-warning/predict")
def predict_early_warning():
    data = request.get_json(silent=True)
    counts = data.get("weeklyCounts") if isinstance(data, dict) else None
    if not isinstance(counts, list) or not counts or any(
        not isinstance(weeks, list) or len(weeks) != 4
        or any(type(count) is not int or count < 0 for count in weeks)
        for weeks in counts
    ):
        return jsonify(error="weeklyCounts must contain rows of four non-negative integers"), 400

    path = Path(os.environ.get("EARLY_WARNING_MODEL_PATH") or DEFAULT_MODEL_PATH)
    if not path.is_file():
        return jsonify(error="Early warning model has not been trained"), 503

    try:
        model = load_model(path)
        scores = model.predict(feature_matrix(counts))
        return jsonify(scores=scores.tolist())
    except (ImportError, OSError, OverflowError, ValueError, RuntimeError):
        current_app.logger.exception("Early warning prediction failed")
        return jsonify(error="Early warning model is unavailable"), 503
