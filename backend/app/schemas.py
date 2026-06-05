from pydantic import BaseModel, Field


class AnalyzeRequest(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lon: float = Field(..., ge=-180, le=180)
    address: str | None = None
    label: str | None = None


class GeocodeResponse(BaseModel):
    label: str
    lat: float = Field(..., ge=-90, le=90)
    lon: float = Field(..., ge=-180, le=180)
    source: str


class RiskTrendPoint(BaseModel):
    day: str
    temperature: float
    rainfall: float
    flood_risk: int
    heat_risk: int
    wind_risk: int
    investment_risk: int


class AnalyzeResponse(BaseModel):
    property_id: str
    location: str
    lat: float
    lon: float
    temperature: float
    humidity: float
    rain_probability: float
    wind_speed: float
    flood_risk: int
    heat_risk: int
    wind_risk: int
    investment_risk: int
    livability_score: int
    climate_alpha_score: int
    ml_property_risk_score: float
    insurance_premium_estimate: int
    report: str
    trend: list[RiskTrendPoint]


class HistoryItem(BaseModel):
    property_id: str
    location: str
    lat: float
    lon: float
    investment_risk: int
    climate_alpha_score: int
    created_at: str


class PortfolioSummary(BaseModel):
    total_assets: int
    high_risk_assets: int
    avg_risk_score: float | None
    climate_exposure: int
    portfolio_risk_index: float | None
    flood_exposure: float | None
    prediction_model_score: float | None
    avg_climate_alpha: float | None


class PortfolioInventoryItem(BaseModel):
    property_id: str
    name: str
    location: str
    lat: float
    lon: float
    investment_risk: int
    flood_risk: int
    heat_risk: int
    wind_risk: int
    livability_score: int
    climate_alpha_score: int
    ml_property_risk_score: float
    created_at: str


class PortfolioActivityItem(BaseModel):
    tone: str
    title: str
    text: str
    created_at: str


class PortfolioExposure(BaseModel):
    low: int
    medium: int
    high: int


class PortfolioAnalytics(BaseModel):
    summary: PortfolioSummary
    inventory: list[PortfolioInventoryItem]
    risk_trend: list[dict]
    activity: list[PortfolioActivityItem]
    matrix: list[int | None]
    exposure: PortfolioExposure
