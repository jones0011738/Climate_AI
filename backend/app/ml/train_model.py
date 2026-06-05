from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from xgboost import XGBRegressor

FEATURES = ["temperature", "humidity", "wind_speed", "precipitation", "rain_probability"]


def generate_dataset(rows: int = 50_000, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    df = pd.DataFrame(
        {
            "temperature": rng.normal(28, 7, rows).clip(-5, 52),
            "humidity": rng.normal(68, 18, rows).clip(15, 100),
            "wind_speed": rng.gamma(2.2, 5.5, rows).clip(0, 90),
            "precipitation": rng.gamma(1.8, 6.0, rows).clip(0, 160),
            "rain_probability": rng.beta(2.2, 2.5, rows) * 100,
        }
    )
    signal = (
        0.32 * df["temperature"]
        + 0.16 * df["humidity"]
        + 0.28 * df["wind_speed"]
        + 0.38 * df["precipitation"]
        + 0.22 * df["rain_probability"]
    )
    interactions = (
        0.018 * df["temperature"] * df["humidity"]
        + 0.035 * df["precipitation"] * (df["rain_probability"] / 10)
        + 0.12 * np.maximum(df["wind_speed"] - 35, 0) ** 1.3
    )
    noise = rng.normal(0, 4, rows)
    df["property_risk_score"] = np.clip((signal + interactions + noise) / 2.2, 0, 100)
    return df


def train_and_save_model(path: str = "models/risk_model.pkl") -> None:
    df = generate_dataset()
    x_train, _, y_train, _ = train_test_split(df[FEATURES], df["property_risk_score"], test_size=0.2, random_state=42)
    pipeline = Pipeline(
        [
            ("scaler", StandardScaler()),
            (
                "model",
                XGBRegressor(
                    n_estimators=240,
                    max_depth=4,
                    learning_rate=0.05,
                    subsample=0.9,
                    colsample_bytree=0.9,
                    objective="reg:squarederror",
                    random_state=42,
                    n_jobs=2,
                ),
            ),
        ]
    )
    pipeline.fit(x_train, y_train)
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, target)


if __name__ == "__main__":
    train_and_save_model()
