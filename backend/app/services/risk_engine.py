from app.ml.predictor import RiskModel


def clamp_score(value: float) -> int:
    return int(max(0, min(100, round(value))))


class RiskEngine:
    def __init__(self, model: RiskModel):
        self.model = model

    def analyze(self, normalized_weather: dict) -> dict:
        daily = normalized_weather["daily"]
        current = normalized_weather["current"]
        trend = [self._score_day(day) for day in daily]
        features = {
            "temperature": current["temperature"],
            "humidity": current["humidity"],
            "wind_speed": current["wind_speed"],
            "precipitation": current["rainfall"],
            "rain_probability": current["rain_probability"],
        }
        ml_score = self.model.predict_risk(features)
        current_scores = trend[0]
        investment_risk = clamp_score(
            0.4 * current_scores["flood_risk"]
            + 0.3 * current_scores["heat_risk"]
            + 0.3 * current_scores["wind_risk"]
        )
        climate_alpha_score = self._alpha_score(trend)
        livability_score = clamp_score(100 - investment_risk + max(climate_alpha_score, -10) * 0.3)
        return {
            **current_scores,
            "investment_risk": investment_risk,
            "livability_score": livability_score,
            "climate_alpha_score": climate_alpha_score,
            "ml_property_risk_score": round(ml_score, 2),
            "features": features,
            "trend": [{**daily[i], **trend[i]} for i in range(len(trend))],
            "insurance_premium_estimate": self.estimate_insurance_premium(investment_risk, current_scores["flood_risk"]),
        }

    def _score_day(self, day: dict) -> dict:
        temp = day["temperature"]
        humidity = day["humidity"]
        rainfall = day["rainfall"]
        rain_probability = day["rain_probability"]
        wind_speed = day["wind_speed"]
        wind_gust = day["wind_gust"]
        storm_probability = day["storm_probability"]

        heat_index = temp + 0.05 * humidity + max(temp - 30, 0) * 1.8
        flood_risk = clamp_score(rainfall * 2.4 + rain_probability * 0.58 + max(humidity - 75, 0) * 0.7)
        heat_risk = clamp_score(max(temp - 22, 0) * 4.1 + max(heat_index - 30, 0) * 2.8 + humidity * 0.13)
        wind_risk = clamp_score(wind_speed * 1.35 + wind_gust * 1.2 + storm_probability * 0.75)
        investment_risk = clamp_score(0.4 * flood_risk + 0.3 * heat_risk + 0.3 * wind_risk)
        return {
            "flood_risk": flood_risk,
            "heat_risk": heat_risk,
            "wind_risk": wind_risk,
            "investment_risk": investment_risk,
        }

    def _alpha_score(self, trend: list[dict]) -> int:
        if len(trend) < 2:
            return 0
        first = trend[0]["investment_risk"]
        last = trend[-1]["investment_risk"]
        return clamp_score(50 + first - last) - 50

    def estimate_insurance_premium(self, investment_risk: int, flood_risk: int) -> int:
        base = 1800
        multiplier = 1 + (investment_risk / 100) * 1.8 + (flood_risk / 100) * 0.8
        return int(round(base * multiplier))
