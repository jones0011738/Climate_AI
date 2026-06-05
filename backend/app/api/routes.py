from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.db.models import AIReport, APILog, Property, RiskScore, WeatherSnapshot
from app.db.session import get_db
from app.ml.predictor import RiskModel
from app.schemas import AnalyzeRequest, AnalyzeResponse, GeocodeResponse, HistoryItem, PortfolioAnalytics
from app.services.geocoder import Geocoder, GeocodingError
from app.services.nvidia_llm import NvidiaLLMClient
from app.services.risk_engine import RiskEngine
from app.services.weather import WeatherAIClient

router = APIRouter()
risk_model = RiskModel()


@router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "ClimateRisk AI"}


@router.get("/api/geocode", response_model=GeocodeResponse)
async def geocode_location(q: str = Query(..., min_length=1, max_length=255)) -> GeocodeResponse:
    try:
        return GeocodeResponse(**await Geocoder().geocode(q))
    except GeocodingError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze_property(
    request: AnalyzeRequest,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AnalyzeResponse:
    started = datetime.utcnow()
    weather_client = WeatherAIClient(settings)
    risk_engine = RiskEngine(risk_model)
    llm = NvidiaLLMClient(settings)

    raw_weather = await weather_client.get_weather(request.lat, request.lon)
    normalized = weather_client.normalize(raw_weather, request.lat, request.lon)
    risk = risk_engine.analyze(normalized)
    location = request.address or normalized.get("location") or f"{request.lat:.4f}, {request.lon:.4f}"

    prop = Property(lat=request.lat, lon=request.lon, label=request.label or "Analyzed Property", location_name=location)
    db.add(prop)
    await db.flush()

    db.add(WeatherSnapshot(property_id=prop.id, raw_response=raw_weather, normalized=normalized))
    db.add(
        RiskScore(
            property_id=prop.id,
            flood_risk=risk["flood_risk"],
            heat_risk=risk["heat_risk"],
            wind_risk=risk["wind_risk"],
            investment_risk=risk["investment_risk"],
            livability_score=risk["livability_score"],
            climate_alpha_score=risk["climate_alpha_score"],
            ml_property_risk_score=risk["ml_property_risk_score"],
            features=risk["features"],
            trend=risk["trend"],
        )
    )

    current = normalized["current"]
    llm_payload = {
        "location": location,
        "temperature": current["temperature"],
        "humidity": current["humidity"],
        "rain_probability": current["rain_probability"],
        "wind_speed": current["wind_speed"],
        "flood_risk": risk["flood_risk"],
        "heat_risk": risk["heat_risk"],
        "wind_risk": risk["wind_risk"],
        "investment_risk": risk["investment_risk"],
        "livability_score": risk["livability_score"],
        "climate_alpha_score": risk["climate_alpha_score"],
    }
    report = await llm.generate_climate_report(llm_payload)
    db.add(AIReport(property_id=prop.id, model=settings.model, prompt_payload=llm_payload, report_text=report))
    db.add(
        APILog(
            provider="WeatherAI+NVIDIA",
            endpoint="/api/analyze",
            status_code=200,
            latency_ms=int((datetime.utcnow() - started).total_seconds() * 1000),
            request_meta={"lat": request.lat, "lon": request.lon},
            response_meta={"investment_risk": risk["investment_risk"]},
        )
    )
    await db.commit()

    return AnalyzeResponse(
        property_id=prop.id,
        location=location,
        lat=request.lat,
        lon=request.lon,
        temperature=current["temperature"],
        humidity=current["humidity"],
        rain_probability=current["rain_probability"],
        wind_speed=current["wind_speed"],
        flood_risk=risk["flood_risk"],
        heat_risk=risk["heat_risk"],
        wind_risk=risk["wind_risk"],
        investment_risk=risk["investment_risk"],
        livability_score=risk["livability_score"],
        climate_alpha_score=risk["climate_alpha_score"],
        ml_property_risk_score=risk["ml_property_risk_score"],
        insurance_premium_estimate=risk["insurance_premium_estimate"],
        report=report,
        trend=risk["trend"],
    )


@router.get("/api/forecast-risk")
async def forecast_risk(db: AsyncSession = Depends(get_db)) -> list[dict]:
    result = await db.execute(select(RiskScore).order_by(desc(RiskScore.created_at)).limit(1))
    score = result.scalar_one_or_none()
    return score.trend if score else []


@router.get("/api/history", response_model=list[HistoryItem])
async def history(db: AsyncSession = Depends(get_db)) -> list[HistoryItem]:
    result = await db.execute(
        select(Property, RiskScore)
        .join(RiskScore, RiskScore.property_id == Property.id)
        .order_by(desc(RiskScore.created_at))
        .limit(25)
    )
    return [
        HistoryItem(
            property_id=prop.id,
            location=prop.location_name,
            lat=prop.lat,
            lon=prop.lon,
            investment_risk=score.investment_risk,
            climate_alpha_score=score.climate_alpha_score,
            created_at=score.created_at.isoformat(),
        )
        for prop, score in result.all()
    ]


@router.get("/api/portfolio", response_model=PortfolioAnalytics)
async def portfolio_analytics(db: AsyncSession = Depends(get_db)) -> PortfolioAnalytics:
    result = await db.execute(
        select(Property, RiskScore)
        .join(RiskScore, RiskScore.property_id == Property.id)
        .order_by(desc(RiskScore.created_at))
    )
    rows = result.all()

    total_assets = len(rows)
    if total_assets == 0:
        return PortfolioAnalytics(
            summary={
                "total_assets": 0,
                "high_risk_assets": 0,
                "avg_risk_score": None,
                "climate_exposure": 0,
                "portfolio_risk_index": None,
                "flood_exposure": None,
                "prediction_model_score": None,
                "avg_climate_alpha": None,
            },
            inventory=[],
            risk_trend=[],
            activity=[],
            matrix=[None] * 15,
            exposure={"low": 0, "medium": 0, "high": 0},
        )

    scores = [score for _, score in rows]
    high_risk_assets = sum(1 for score in scores if score.investment_risk >= 70)
    medium_risk_assets = sum(1 for score in scores if 45 <= score.investment_risk < 70)
    low_risk_assets = total_assets - high_risk_assets - medium_risk_assets
    avg_risk = sum(score.investment_risk for score in scores) / total_assets
    avg_flood = sum(score.flood_risk for score in scores) / total_assets
    avg_model = sum(score.ml_property_risk_score for score in scores) / total_assets
    avg_alpha = sum(score.climate_alpha_score for score in scores) / total_assets
    climate_exposure = sum(score.investment_risk for score in scores)

    inventory = [
        {
            "property_id": prop.id,
            "name": prop.label or "Analyzed Property",
            "location": prop.location_name,
            "lat": prop.lat,
            "lon": prop.lon,
            "investment_risk": score.investment_risk,
            "flood_risk": score.flood_risk,
            "heat_risk": score.heat_risk,
            "wind_risk": score.wind_risk,
            "livability_score": score.livability_score,
            "climate_alpha_score": score.climate_alpha_score,
            "ml_property_risk_score": score.ml_property_risk_score,
            "created_at": score.created_at.isoformat(),
        }
        for prop, score in rows
    ]

    trend_rows = list(reversed(rows[:25]))
    risk_trend = [
        {
            "day": score.created_at.strftime("%m/%d %H:%M"),
            "location": prop.location_name,
            "investment_risk": score.investment_risk,
            "flood_risk": score.flood_risk,
            "heat_risk": score.heat_risk,
            "wind_risk": score.wind_risk,
        }
        for prop, score in trend_rows
    ]

    activity = []
    for prop, score in rows[:10]:
        if score.investment_risk >= 70:
            tone = "warning"
            title = "High Risk Analysis"
            text = f"{prop.location_name} scored {score.investment_risk}/100 investment risk."
        elif score.climate_alpha_score > 0:
            tone = "success"
            title = "Positive Climate Alpha"
            text = f"{prop.location_name} has a +{score.climate_alpha_score} seven-day climate alpha signal."
        else:
            tone = "info"
            title = "Property Analysis Completed"
            text = f"{prop.location_name} scored {score.investment_risk}/100 investment risk."
        activity.append({"tone": tone, "title": title, "text": text, "created_at": score.created_at.isoformat()})

    matrix: list[int | None] = [score.investment_risk for score in scores[:15]]
    matrix.extend([None] * (15 - len(matrix)))

    return PortfolioAnalytics(
        summary={
            "total_assets": total_assets,
            "high_risk_assets": high_risk_assets,
            "avg_risk_score": round(avg_risk, 1),
            "climate_exposure": climate_exposure,
            "portfolio_risk_index": round(avg_risk, 1),
            "flood_exposure": round(avg_flood, 1),
            "prediction_model_score": round(avg_model, 1),
            "avg_climate_alpha": round(avg_alpha, 1),
        },
        inventory=inventory,
        risk_trend=risk_trend,
        activity=activity,
        matrix=matrix,
        exposure={"low": low_risk_assets, "medium": medium_risk_assets, "high": high_risk_assets},
    )
