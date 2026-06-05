from typing import Any

import httpx

from app.core.config import Settings

SYSTEM_PROMPT = """You are a senior Climate Risk Analyst for real estate investment firms, insurance companies, and urban development agencies.

You convert structured climate risk data into professional investment-grade reports.

You must:
- Explain risks clearly
- Provide investment recommendation
- Provide insurance implications
- Be concise but executive-level
- Avoid hallucination beyond given data

Use this output format:
1. Executive Summary
2. Climate Risk Breakdown
3. Investment Implications
4. Insurance Impact
5. Recommendation (Buy / Hold / Avoid)
6. Final Score & Rating
"""


class NvidiaLLMClient:
    def __init__(self, settings: Settings):
        self.settings = settings

    async def generate_climate_report(self, structured_risk_json: dict[str, Any]) -> str:
        if not self.settings.nvidia_api_key:
            return self._fallback_report(structured_risk_json)

        headers = {
            "Authorization": f"Bearer {self.settings.nvidia_api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": self.settings.model,
            "temperature": 0.2,
            "max_tokens": 1100,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": str(structured_risk_json)},
            ],
        }
        async with httpx.AsyncClient(base_url=self.settings.nvidia_base_url, timeout=45) as client:
            response = await client.post("/chat/completions", json=payload, headers=headers)
            response.raise_for_status()
            data = response.json()
            return data["choices"][0]["message"]["content"]

    def _fallback_report(self, data: dict[str, Any]) -> str:
        recommendation = "Buy" if data["investment_risk"] < 40 else "Hold" if data["investment_risk"] < 70 else "Avoid"
        rating = "Low Risk" if data["investment_risk"] < 40 else "Moderate Risk" if data["investment_risk"] < 70 else "High Risk"
        return f"""1. Executive Summary
The property at {data["location"]} has an investment climate risk score of {data["investment_risk"]}/100. The strongest observed exposure is flood risk at {data["flood_risk"]}/100, with heat risk at {data["heat_risk"]}/100 and wind risk at {data["wind_risk"]}/100.

2. Climate Risk Breakdown
Current conditions show temperature of {data["temperature"]} C, humidity of {data["humidity"]}%, rain probability of {data["rain_probability"]}%, and wind speed of {data["wind_speed"]} kph. Climate alpha is {data["climate_alpha_score"]}, indicating the short-term trend is {"improving" if data["climate_alpha_score"] > 0 else "worsening" if data["climate_alpha_score"] < 0 else "stable"}.

3. Investment Implications
The composite score suggests {rating.lower()} for acquisition underwriting. Investors should price resilience capital expenditure, drainage quality, and tenant continuity risk into the model.

4. Insurance Impact
Expected premium pressure is elevated when flood and composite scores rise. Validate flood exclusions, business interruption coverage, and deductible sensitivity before closing.

5. Recommendation (Buy / Hold / Avoid)
{recommendation}

6. Final Score & Rating
Final score: {data["investment_risk"]}/100. Rating: {rating}."""
