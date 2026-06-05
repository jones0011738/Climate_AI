# ClimateRisk AI

ClimateRisk AI is a real estate climate intelligence platform for property-level risk analysis. It is built for an investment workflow: choose a location, analyze climate exposure, review the portfolio impact, and export an investment-grade report.

This is not a weather dashboard. Weather data is only the input. The product turns that input into flood, heat, wind, investment, livability, insurance, and climate-alpha signals, then uses an NVIDIA-hosted LLM to turn the structured risk output into an executive report.

## What It Does

- Accepts a typed place name, latitude/longitude, preset city, or clicked map point.
- Resolves locations through the backend geocoder.
- Fetches WeatherAI data when credentials are available.
- Falls back to synthetic local weather data when external keys are not configured.
- Computes deterministic climate risk scores.
- Uses an XGBoost-compatible ML layer with a deterministic fallback.
- Stores raw weather, properties, risk scores, and reports.
- Generates an NVIDIA LLM climate investment report when an API key is available.
- Shows all dashboard and portfolio metrics from analyzed data only.
- Exports reports as PDF.
- Uses a real OpenStreetMap basemap through a local tile proxy, with a styled local fallback.

## Architecture

```text
Next.js dashboard
  |
  v
FastAPI backend
  |
  +-- Geocoding service
  +-- WeatherAI client
  +-- Risk engine
  +-- ML predictor
  +-- NVIDIA LLM report service
  |
  v
Database
  users
  properties
  weather_snapshots
  risk_scores
  ai_reports
  api_logs
```

## Tech Stack

Backend:
- FastAPI
- Python
- Pydantic
- SQLAlchemy async
- HTTPX

ML:
- XGBoost-compatible predictor
- scikit-learn
- pandas
- NumPy

Frontend:
- Next.js 15 App Router
- TypeScript
- TailwindCSS
- Recharts
- Leaflet
- jsPDF

Database:
- PostgreSQL for Docker/deployment
- SQLite for the local Windows launcher scripts

## Local Development

The local Windows setup currently uses:

- Frontend: `http://127.0.0.1:3100`
- Backend: `http://127.0.0.1:8100`

Port `8000` is used by another app on this machine, so the local backend scripts use `8100`.

Start backend:

```powershell
.\start-backend.cmd
```

Start frontend:

```powershell
.\start-frontend.cmd
```

For development mode, this also works from `frontend`:

```powershell
npm.cmd run dev -- -H 127.0.0.1 -p 3100
```

## Docker

When Docker Desktop is available:

```bash
docker-compose up --build
```

Docker Compose starts:

- `postgres`
- `backend`
- `frontend`

## Environment

Copy the safe template and fill in real keys when you have them:

```bash
cp .env.template .env
```

Important backend variables:

```text
DATABASE_URL=
WEATHERAI_API_KEY=
NVIDIA_API_KEY=
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
MODEL=meta/llama-3.3-70b-instruct
CORS_ORIGINS=["http://127.0.0.1:3100","http://localhost:3100"]
```

Important frontend variable:

```text
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8100
```

Do not commit `.env` or `.env.example`. They are ignored on purpose because local copies may contain real credentials.

## Main API Endpoints

Health:

```bash
curl http://127.0.0.1:8100/health
```

Geocode a place or coordinate pair:

```bash
curl "http://127.0.0.1:8100/api/geocode?q=Mombasa"
curl "http://127.0.0.1:8100/api/geocode?q=-4.0505,39.6672"
```

Analyze a property:

```bash
curl -X POST http://127.0.0.1:8100/api/analyze \
  -H "Content-Type: application/json" \
  -d "{\"lat\":-1.2921,\"lon\":36.8219,\"address\":\"Nairobi\"}"
```

Portfolio analytics:

```bash
curl http://127.0.0.1:8100/api/portfolio
```

Forecast trend:

```bash
curl http://127.0.0.1:8100/api/forecast-risk
```

History:

```bash
curl http://127.0.0.1:8100/api/history
```

## Risk Methodology

The core scoring model computes:

- Flood risk from rainfall, rain probability, and humidity.
- Heat risk from temperature, humidity, and heat index.
- Wind risk from wind speed, gusts, and storm signals.
- Investment risk as:

```text
0.4 * flood + 0.3 * heat + 0.3 * wind
```

Climate alpha measures short-term trend direction. Improving climate conditions produce a positive score. Worsening conditions produce a negative score.

The ML layer can train on 50,000 synthetic climate-property records and save a model to:

```text
backend/models/risk_model.pkl
```

If the trained model is missing or dependencies are unavailable, the backend uses a deterministic fallback so the product stays usable.

## WeatherAI

WeatherAI is called through:

```text
GET https://api.weather-ai.co/v1/weather?lat={lat}&lon={lon}&days=7&ai=true
```

The client includes:

- async HTTPX requests
- retry logic
- TTL caching
- basic rate-limit spacing
- raw response storage

If `WEATHERAI_API_KEY` is not set, local synthetic weather is used.

## NVIDIA LLM

The report engine uses the NVIDIA OpenAI-compatible API:

```text
POST {NVIDIA_BASE_URL}/chat/completions
```

Default model:

```text
meta/llama-3.3-70b-instruct
```

If `NVIDIA_API_KEY` is not set, the backend returns a deterministic report fallback.

## Current Product Surface

The app currently includes:

- Intelligence Hub
- Portfolio View
- Property Scan
- Risk Reports
- Settings

Removed intentionally:

- Support nav page
- Account nav page
- Notification top-bar button
- History top-bar button

## Testing

Useful checks:

```powershell
python -m compileall backend/app
cd frontend
npx.cmd tsc --noEmit
npx.cmd playwright test e2e-analyze.spec.ts --reporter=list --timeout=180000 --workers=1
```

The browser tests cover:

- property analysis
- typed place geocoding
- typed coordinate reverse geocoding
- stale coordinate regression
- map tile loading and map-click location selection
- removed nav controls
- portfolio dashboard data from real analyses
- projection button behavior
- generated final report assessment

## Deployment Notes

On Render or Railway, deploy:

- PostgreSQL database
- backend service from `backend/Dockerfile`
- frontend service from `frontend/Dockerfile`

Set backend environment variables in the hosting provider. Set `NEXT_PUBLIC_API_BASE_URL` on the frontend to the deployed backend URL.

## Repository Hygiene

The repository intentionally ignores:

- `.env` and secret files
- `.env.example` when used for local credentials
- local logs
- local SQLite databases
- generated Python caches
- `node_modules`
- Next build output
- local handoff/troubleshooting files
- Windows launcher scripts requested out of source commits
