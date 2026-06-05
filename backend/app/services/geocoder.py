import re

import httpx


class GeocodingError(ValueError):
    pass


class Geocoder:
    def __init__(self) -> None:
        self._coordinate_pattern = re.compile(
            r"^\s*(?P<lat>-?\d+(?:\.\d+)?)\s*[, ]\s*(?P<lon>-?\d+(?:\.\d+)?)\s*$"
        )

    async def geocode(self, query: str) -> dict:
        cleaned = query.strip()
        if not cleaned:
            raise GeocodingError("Enter a location name or latitude/longitude.")

        coordinate_match = self._coordinate_pattern.match(cleaned)
        if coordinate_match:
            lat = float(coordinate_match.group("lat"))
            lon = float(coordinate_match.group("lon"))
            self._validate_coordinates(lat, lon)
            label = await self._reverse_geocode(lat, lon)
            return {
                "label": label or f"{lat:.5f}, {lon:.5f}",
                "lat": lat,
                "lon": lon,
                "source": "reverse" if label else "coordinates",
            }

        params = {"q": cleaned, "format": "jsonv2", "limit": 1}
        headers = {"User-Agent": "ClimateRiskAI/1.0 local-development"}
        try:
            async with httpx.AsyncClient(timeout=12) as client:
                response = await client.get("https://nominatim.openstreetmap.org/search", params=params, headers=headers)
                response.raise_for_status()
        except httpx.HTTPError as exc:
            raise GeocodingError("Could not reach geocoding service. Try latitude/longitude coordinates.") from exc

        results = response.json()
        if not results:
            raise GeocodingError(f"No location found for '{cleaned}'. Try a more specific place name.")

        first = results[0]
        lat = float(first["lat"])
        lon = float(first["lon"])
        self._validate_coordinates(lat, lon)
        return {
            "label": first.get("display_name") or cleaned,
            "lat": lat,
            "lon": lon,
            "source": "nominatim",
        }

    def _validate_coordinates(self, lat: float, lon: float) -> None:
        if lat < -90 or lat > 90 or lon < -180 or lon > 180:
            raise GeocodingError("Latitude must be -90 to 90 and longitude must be -180 to 180.")

    async def _reverse_geocode(self, lat: float, lon: float) -> str | None:
        params = {"lat": lat, "lon": lon, "format": "jsonv2", "zoom": 16}
        headers = {"User-Agent": "ClimateRiskAI/1.0 local-development"}
        try:
            async with httpx.AsyncClient(timeout=12) as client:
                response = await client.get("https://nominatim.openstreetmap.org/reverse", params=params, headers=headers)
                response.raise_for_status()
        except httpx.HTTPError:
            return None

        data = response.json()
        return data.get("display_name")
