from pathlib import Path

import joblib
import pandas as pd

from app.core.config import get_settings

FEATURES = ["temperature", "humidity", "wind_speed", "precipitation", "rain_probability"]


class RiskModel:
    def __init__(self) -> None:
        self.settings = get_settings()
        self._model = None

    def predict_risk(self, features: dict[str, float]) -> float:
        try:
            model = self._load()
            row = pd.DataFrame([{name: float(features[name]) for name in FEATURES}])
            return float(max(0, min(100, model.predict(row)[0])))
        except Exception:
            return self._deterministic_prediction(features)

    def _load(self):
        if self._model is None:
            path = Path(self.settings.model_path)
            if not path.exists():
                from app.ml.train_model import train_and_save_model

                train_and_save_model(str(path))
            self._model = joblib.load(path)
        return self._model

    def _deterministic_prediction(self, features: dict[str, float]) -> float:
        score = (
            float(features["temperature"]) * 1.2
            + float(features["humidity"]) * 0.22
            + float(features["wind_speed"]) * 0.9
            + float(features["precipitation"]) * 1.8
            + float(features["rain_probability"]) * 0.35
        )
        return float(max(0, min(100, score)))
