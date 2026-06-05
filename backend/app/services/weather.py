import hashlib
import asyncio
import time
from datetime import UTC, datetime, timedelta
from typing import Any

import httpx
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential

from app.core.config import Settings


class WeatherAIClient:
    _cache: dict[str, tuple[float, dict[str, Any]]] = {}
    _rate_lock = asyncio.Lock()
    _last_request_at = 0.0

    def __init__(self, settings: Settings):
        self.settings = settings

    async def get_weather(self, lat: float, lon: float, days: int = 7) -> dict[str, Any]:
        key = self._cache_key(lat, lon, days)
        cached = self._cache.get(key)
        if cached and cached[0] > time.time():
            return cached[1]

        if not self.settings.weatherai_api_key:
            payload = self._synthetic_weather(lat, lon, days)
        else:
            payload = await self._fetch_weather(lat, lon, days)

        self._cache[key] = (time.time() + self.settings.weather_cache_ttl_seconds, payload)
        return payload

    @retry(
        retry=retry_if_exception_type((httpx.TimeoutException, httpx.HTTPStatusError, httpx.TransportError)),
        wait=wait_exponential(multiplier=1, min=1, max=10),
        stop=stop_after_attempt(4),
        reraise=True,
    )
    async def _fetch_weather(self, lat: float, lon: float, days: int) -> dict[str, Any]:
        headers = {"Authorization": f"Bearer {self.settings.weatherai_api_key}"}
        params = {"lat": lat, "lon": lon, "days": days, "ai": "true"}
        async with self._rate_lock:
            wait_for = 0.75 - (time.time() - self._last_request_at)
            if wait_for > 0:
                await asyncio.sleep(wait_for)
            self.__class__._last_request_at = time.time()
        async with httpx.AsyncClient(
            base_url=self.settings.weatherai_base_url,
            timeout=self.settings.weather_timeout_seconds,
        ) as client:
            response = await client.get("/v1/weather", params=params, headers=headers)
            response.raise_for_status()
            return response.json()

    def normalize(self, payload: dict[str, Any], lat: float, lon: float) -> dict[str, Any]:
        daily = payload.get("daily") or payload.get("forecast") or payload.get("days") or []
        if not daily:
            daily = self._synthetic_weather(lat, lon, 7)["daily"]

        normalized_days = []
        for i, item in enumerate(daily[:7]):
            normalized_days.append(
                {
                    "day": item.get("date") or item.get("day") or (datetime.now(UTC) + timedelta(days=i)).date().isoformat(),
                    "temperature": float(item.get("temperature") or item.get("temp") or item.get("avg_temp_c") or 26),
                    "humidity": float(item.get("humidity") or item.get("relative_humidity") or 70),
                    "rainfall": float(item.get("rainfall") or item.get("precipitation") or item.get("precip_mm") or 0),
                    "rain_probability": float(item.get("rain_probability") or item.get("precipitation_probability") or 35),
                    "wind_speed": float(item.get("wind_speed") or item.get("wind_kph") or 12),
                    "wind_gust": float(item.get("wind_gust") or item.get("gust_kph") or item.get("wind_speed") or 14),
                    "storm_probability": float(item.get("storm_probability") or item.get("storm_risk") or 5),
                }
            )

        first = normalized_days[0]
        return {
            "location": payload.get("location", {}).get("name") if isinstance(payload.get("location"), dict) else payload.get("location"),
            "current": first,
            "daily": normalized_days,
        }

    def _cache_key(self, lat: float, lon: float, days: int) -> str:
        return hashlib.sha256(f"{lat:.4f}:{lon:.4f}:{days}".encode()).hexdigest()

    def _synthetic_weather(self, lat: float, lon: float, days: int) -> dict[str, Any]:
        seed = int(abs(lat * 1000) + abs(lon * 1000)) % 37
        baseline_temp = 22 + (abs(lat) % 15) * 0.45 + seed % 6
        baseline_humidity = 52 + seed % 32
        daily = []
        for i in range(days):
            temp = baseline_temp + ((i % 3) - 1) * 1.7
            rain = max(0, (seed % 12) + i * 1.6 - 3)
            daily.append(
                {
                    "date": (datetime.now(UTC) + timedelta(days=i)).date().isoformat(),
                    "temperature": round(temp, 1),
                    "humidity": min(96, round(baseline_humidity + i * 1.2, 1)),
                    "rainfall": round(rain, 1),
                    "rain_probability": min(95, round(30 + rain * 4.2, 1)),
                    "wind_speed": round(10 + (seed % 8) + i * 0.8, 1),
                    "wind_gust": round(14 + (seed % 10) + i * 1.1, 1),
                    "storm_probability": min(60, round(4 + rain * 1.8, 1)),
                }
            )
        return {"location": {"name": f"{lat:.4f}, {lon:.4f}"}, "daily": daily, "source": "synthetic-dev"}
