export type RiskTrendPoint = {
  day: string;
  temperature: number;
  rainfall: number;
  flood_risk: number;
  heat_risk: number;
  wind_risk: number;
  investment_risk: number;
};

export type Analysis = {
  property_id: string;
  location: string;
  lat: number;
  lon: number;
  temperature: number;
  humidity: number;
  rain_probability: number;
  wind_speed: number;
  flood_risk: number;
  heat_risk: number;
  wind_risk: number;
  investment_risk: number;
  livability_score: number;
  climate_alpha_score: number;
  ml_property_risk_score: number;
  insurance_premium_estimate: number;
  report: string;
  trend: RiskTrendPoint[];
};

export type GeocodedLocation = {
  label: string;
  lat: number;
  lon: number;
  source: string;
};

export type PortfolioInventoryItem = {
  property_id: string;
  name: string;
  location: string;
  lat: number;
  lon: number;
  investment_risk: number;
  flood_risk: number;
  heat_risk: number;
  wind_risk: number;
  livability_score: number;
  climate_alpha_score: number;
  ml_property_risk_score: number;
  created_at: string;
};

export type PortfolioAnalytics = {
  summary: {
    total_assets: number;
    high_risk_assets: number;
    avg_risk_score: number | null;
    climate_exposure: number;
    portfolio_risk_index: number | null;
    flood_exposure: number | null;
    prediction_model_score: number | null;
    avg_climate_alpha: number | null;
  };
  inventory: PortfolioInventoryItem[];
  risk_trend: Array<{
    day: string;
    location: string;
    investment_risk: number;
    flood_risk: number;
    heat_risk: number;
    wind_risk: number;
  }>;
  activity: Array<{
    tone: "info" | "success" | "warning";
    title: string;
    text: string;
    created_at: string;
  }>;
  matrix: Array<number | null>;
  exposure: {
    low: number;
    medium: number;
    high: number;
  };
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8100";

export async function analyzeProperty(input: { lat: number; lon: number; address?: string; label?: string }): Promise<Analysis> {
  const response = await fetch(`${API_BASE}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error(`Analysis failed: ${response.status}`);
  }
  return response.json();
}

export async function geocodeLocation(query: string): Promise<GeocodedLocation> {
  const response = await fetch(`${API_BASE}/api/geocode?q=${encodeURIComponent(query)}`);
  if (!response.ok) {
    const detail = await response.json().catch(() => null);
    throw new Error(detail?.detail ?? `Location lookup failed: ${response.status}`);
  }
  return response.json();
}

export async function getPortfolioAnalytics(): Promise<PortfolioAnalytics> {
  const response = await fetch(`${API_BASE}/api/portfolio`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Portfolio analytics failed: ${response.status}`);
  }
  return response.json();
}
