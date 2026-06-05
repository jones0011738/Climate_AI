from sqlalchemy import Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDMixin


class User(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "users"

    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    name: Mapped[str | None] = mapped_column(String(120), nullable=True)


class Property(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "properties"

    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    label: Mapped[str] = mapped_column(String(255), default="Analyzed Property")
    location_name: Mapped[str] = mapped_column(String(255), default="Unknown location")
    lat: Mapped[float] = mapped_column(Float, index=True)
    lon: Mapped[float] = mapped_column(Float, index=True)

    weather_snapshots: Mapped[list["WeatherSnapshot"]] = relationship(back_populates="property")
    risk_scores: Mapped[list["RiskScore"]] = relationship(back_populates="property")
    ai_reports: Mapped[list["AIReport"]] = relationship(back_populates="property")


class WeatherSnapshot(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "weather_snapshots"

    property_id: Mapped[str] = mapped_column(ForeignKey("properties.id"))
    provider: Mapped[str] = mapped_column(String(80), default="WeatherAI")
    raw_response: Mapped[dict] = mapped_column(JSON)
    normalized: Mapped[dict] = mapped_column(JSON)

    property: Mapped[Property] = relationship(back_populates="weather_snapshots")


class RiskScore(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "risk_scores"

    property_id: Mapped[str] = mapped_column(ForeignKey("properties.id"))
    flood_risk: Mapped[int] = mapped_column(Integer)
    heat_risk: Mapped[int] = mapped_column(Integer)
    wind_risk: Mapped[int] = mapped_column(Integer)
    investment_risk: Mapped[int] = mapped_column(Integer)
    livability_score: Mapped[int] = mapped_column(Integer)
    climate_alpha_score: Mapped[int] = mapped_column(Integer)
    ml_property_risk_score: Mapped[float] = mapped_column(Float)
    features: Mapped[dict] = mapped_column(JSON)
    trend: Mapped[list[dict]] = mapped_column(JSON)

    property: Mapped[Property] = relationship(back_populates="risk_scores")


class AIReport(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "ai_reports"

    property_id: Mapped[str] = mapped_column(ForeignKey("properties.id"))
    model: Mapped[str] = mapped_column(String(120))
    prompt_payload: Mapped[dict] = mapped_column(JSON)
    report_text: Mapped[str] = mapped_column(Text)

    property: Mapped[Property] = relationship(back_populates="ai_reports")


class APILog(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "api_logs"

    provider: Mapped[str] = mapped_column(String(80))
    endpoint: Mapped[str] = mapped_column(String(255))
    status_code: Mapped[int | None] = mapped_column(Integer, nullable=True)
    latency_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    request_meta: Mapped[dict] = mapped_column(JSON, default=dict)
    response_meta: Mapped[dict] = mapped_column(JSON, default=dict)
