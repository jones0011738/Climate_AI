"use client";

import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Building2,
  Download,
  FileText,
  Filter,
  Layers,
  LineChart,
  LocateFixed,
  MapPin,
  Minus,
  MoreVertical,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Star,
  Waves,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Image from "next/image";

import { MapPanel, type SelectedLocation } from "@/components/map-panel";
import { downloadAnalysisPdf } from "@/components/report-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Analysis, PortfolioAnalytics, PortfolioInventoryItem, analyzeProperty, geocodeLocation, getPortfolioAnalytics } from "@/lib/api";
import { cn, recommendation } from "@/lib/utils";

type View = "hub" | "portfolio" | "scan" | "reports" | "settings";
type Notice = { tone: "info" | "success" | "warning"; text: string } | null;
const PRODUCT_NAME = "ClimateRisk AI";
const PRODUCT_DESCRIPTION = "Real Estate Climate Intelligence Platform";

const navItems: { id: View; label: string; icon: React.ElementType }[] = [
  { id: "hub", label: "Intelligence Hub", icon: LineChart },
  { id: "portfolio", label: "Portfolio View", icon: Building2 },
  { id: "scan", label: "Property Scan", icon: LocateFixed },
  { id: "reports", label: "Risk Reports", icon: FileText },
  { id: "settings", label: "Settings", icon: Settings },
];

const locationCatalog: SelectedLocation[] = [
  { label: "Nairobi", lat: -1.2921, lon: 36.8219 },
  { label: "Miami", lat: 25.7617, lon: -80.1918 },
  { label: "Phoenix", lat: 33.4484, lon: -112.074 },
  { label: "San Francisco", lat: 37.7937, lon: -122.3995 },
  { label: "New York", lat: 40.7128, lon: -74.006 },
  { label: "London", lat: 51.5074, lon: -0.1278 },
  { label: "Dubai", lat: 25.2048, lon: 55.2708 },
  { label: "Singapore", lat: 1.3521, lon: 103.8198 },
  { label: "Cape Town", lat: -33.9249, lon: 18.4241 },
  { label: "Tokyo", lat: 35.6762, lon: 139.6503 },
  { label: "Sydney", lat: -33.8688, lon: 151.2093 },
  { label: "Lagos", lat: 6.5244, lon: 3.3792 },
];

export default function Home() {
  const [view, setView] = useState<View>("scan");
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [address, setAddress] = useState("");
  const [selectedLocation, setSelectedLocation] = useState<SelectedLocation | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [comparison, setComparison] = useState<Analysis[]>([]);
  const [portfolioData, setPortfolioData] = useState<PortfolioAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [resolvingLocation, setResolvingLocation] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [portfolioFilter, setPortfolioFilter] = useState<"all" | "high">("all");
  const [sortDesc, setSortDesc] = useState(true);
  const [chartRange, setChartRange] = useState<"1Y" | "5Y" | "MAX">("1Y");
  const [mapLayers, setMapLayers] = useState(true);

  const sortedInventory = useMemo(() => {
    return [...(portfolioData?.inventory ?? [])]
      .filter((item) => (portfolioFilter === "high" ? item.investment_risk >= 70 : true))
      .sort((a, b) => (sortDesc ? b.investment_risk - a.investment_risk : a.investment_risk - b.investment_risk));
  }, [portfolioData, portfolioFilter, sortDesc]);

  async function refreshPortfolioAnalytics() {
    setAnalyticsLoading(true);
    try {
      setPortfolioData(await getPortfolioAnalytics());
    } catch (error) {
      setNotice({ tone: "warning", text: error instanceof Error ? error.message : "Portfolio analytics failed." });
    } finally {
      setAnalyticsLoading(false);
    }
  }

  useEffect(() => {
    void refreshPortfolioAnalytics();
  }, []);

  function selectLocation(location: SelectedLocation) {
    setSelectedLocation(location);
    setAddress(location.label);
    setLat(String(location.lat));
    setLon(String(location.lon));
    setNotice({ tone: "info", text: `Selected ${location.label}. The map has moved to this location.` });
  }

  function addressCoordinateQuery(): string | null {
    const coordinateMatch = address
      .trim()
      .match(/^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (!coordinateMatch) return null;

    const matchedLat = Number(coordinateMatch[1]);
    const matchedLon = Number(coordinateMatch[2]);
    return Number.isFinite(matchedLat) && Number.isFinite(matchedLon) ? `${matchedLat},${matchedLon}` : null;
  }

  function coordinateQueryFromInput(): string | null {
    const addressCoordinates = addressCoordinateQuery();
    if (addressCoordinates) return addressCoordinates;

    const parsedLat = Number(lat);
    const parsedLon = Number(lon);
    if (Number.isFinite(parsedLat) && Number.isFinite(parsedLon)) {
      return `${parsedLat},${parsedLon}`;
    }
    return null;
  }

  function formMatchesSelectedLocation(): boolean {
    if (!selectedLocation) return false;
    const parsedLat = Number(lat);
    const parsedLon = Number(lon);
    return (
      address.trim() === selectedLocation.label
      && Number.isFinite(parsedLat)
      && Number.isFinite(parsedLon)
      && Math.abs(parsedLat - selectedLocation.lat) < 0.000001
      && Math.abs(parsedLon - selectedLocation.lon) < 0.000001
    );
  }

  async function resolveTypedLocation(): Promise<SelectedLocation | null> {
    const addressCoordinates = addressCoordinateQuery();
    if (addressCoordinates) {
      return resolveGeocodeQuery(addressCoordinates, true);
    }

    if (formMatchesSelectedLocation()) {
      return selectedLocation;
    }

    const exact = locationCatalog.find((item) => item.label.toLowerCase() === address.trim().toLowerCase());
    if (exact) {
      selectLocation(exact);
      return exact;
    }
    const partial = locationCatalog.find((item) => item.label.toLowerCase().includes(address.trim().toLowerCase()));
    if (partial && address.trim()) {
      selectLocation(partial);
      return partial;
    }

    if (address.trim()) {
      return resolveGeocodeQuery(address.trim(), false);
    }

    const coordinateQuery = coordinateQueryFromInput();
    if (coordinateQuery) {
      return resolveGeocodeQuery(coordinateQuery, true);
    }

    if (!address.trim()) {
      setNotice({ tone: "warning", text: "Type a location name or enter latitude and longitude." });
      return null;
    }
    return null;
  }

  async function resolveGeocodeQuery(query: string, isCoordinateQuery: boolean): Promise<SelectedLocation | null> {
    setResolvingLocation(true);
    try {
      const resolved = await geocodeLocation(query);
      const location = { label: resolved.label, lat: resolved.lat, lon: resolved.lon };
      selectLocation(location);
      setNotice({
        tone: "success",
        text: isCoordinateQuery
          ? `Resolved coordinates to ${resolved.label}. The map has moved to that location.`
          : `Resolved ${resolved.label}. The map has moved to that location.`,
      });
      return location;
    } catch (error) {
      setNotice({ tone: "warning", text: error instanceof Error ? error.message : "Location lookup failed." });
      return null;
    } finally {
      setResolvingLocation(false);
    }
  }

  function useTypedLocation() {
    void resolveTypedLocation();
  }

  async function runAnalysis(next?: SelectedLocation) {
    const input = next ?? (formMatchesSelectedLocation() ? selectedLocation : await resolveTypedLocation());
    if (!input) {
      setNotice({ tone: "warning", text: "Choose a location first. Use the city list, enter coordinates, or click the map." });
      return;
    }
    if (!Number.isFinite(input.lat) || !Number.isFinite(input.lon)) {
      setNotice({ tone: "warning", text: "Enter valid latitude and longitude values before analysis." });
      return;
    }
    setLoading(true);
    setNotice(null);
    setView("scan");
    try {
      const result = await analyzeProperty({ lat: input.lat, lon: input.lon, address: input.label });
      setAnalysis(result);
      setAddress(input.label);
      setLat(String(input.lat));
      setLon(String(input.lon));
      setComparison((items) => [result, ...items.filter((item) => item.property_id !== result.property_id)].slice(0, 2));
      await refreshPortfolioAnalytics();
      setNotice({ tone: "success", text: "Property scan completed and NVIDIA report generated." });
    } catch (error) {
      setNotice({ tone: "warning", text: error instanceof Error ? error.message : "Analysis failed." });
    } finally {
      setLoading(false);
    }
  }

  function handleTopAction(action: string) {
    if (action === "export") {
      void downloadAnalysisPdf(analysis);
      setNotice({ tone: analysis ? "success" : "warning", text: analysis ? "PDF export started." : "Run an analysis before exporting a PDF." });
      return;
    }
    setNotice({ tone: "info", text: `${action} panel opened.` });
  }

  return (
    <main className="flex min-h-screen bg-[#031427] text-[#d3e4fe]">
      <SideNav view={view} setView={setView} onRecalculate={() => void runAnalysis()} />
      <section className="min-w-0 flex-1 pl-0 md:pl-[280px]">
        <TopBar
          address={address}
          setAddress={setAddress}
            onAnalyze={() => void runAnalysis()}
          onAction={handleTopAction}
          loading={loading}
        />
        <div className="min-h-screen px-4 pb-8 pt-20 md:px-6">
          {notice && <NoticeBar notice={notice} onClose={() => setNotice(null)} />}
          {view === "hub" && (
            <HubView analysis={analysis} portfolioData={portfolioData} chartRange={chartRange} setChartRange={setChartRange} onAnalyze={() => setView("scan")} />
          )}
          {view === "portfolio" && (
            <PortfolioView
              analytics={portfolioData}
              rows={sortedInventory}
              loading={analyticsLoading}
              filter={portfolioFilter}
              setFilter={setPortfolioFilter}
              sortDesc={sortDesc}
              setSortDesc={setSortDesc}
              onExport={() => handleTopAction("export")}
              onAssetAction={(asset) => setNotice({ tone: "info", text: `${asset} action menu opened.` })}
            />
          )}
          {view === "scan" && (
            <ScanView
              analysis={analysis}
              loading={loading}
              lat={lat}
              lon={lon}
              address={address}
              setLat={setLat}
              setLon={setLon}
              setAddress={setAddress}
              selectedLocation={selectedLocation}
              selectLocation={selectLocation}
              useTypedLocation={useTypedLocation}
              resolvingLocation={resolvingLocation}
              runAnalysis={runAnalysis}
              comparison={comparison}
              mapLayers={mapLayers}
              setMapLayers={setMapLayers}
            />
          )}
          {view === "reports" && <ReportView analysis={analysis} onDownload={() => handleTopAction("export")} onRegenerate={() => void runAnalysis()} />}
          {view === "settings" && <SettingsView onNotice={setNotice} />}
        </div>
      </section>
    </main>
  );
}

function SideNav({
  view,
  setView,
  onRecalculate,
}: {
  view: View;
  setView: (view: View) => void;
  onRecalculate: () => void;
}) {
  return (
    <aside className="fixed left-0 top-0 z-50 hidden h-full w-[280px] flex-col border-r border-white/10 bg-[#031427]/45 px-4 py-8 backdrop-blur-xl md:flex">
      <div className="mb-10 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-primary text-primary-foreground">
          <Image src="/climaterisk-logo.svg" alt="ClimateRisk AI logo" width={40} height={40} priority />
        </div>
        <div className="min-w-0">
          <div className="text-base font-bold leading-tight tracking-tight text-primary">{PRODUCT_NAME}</div>
          <div className="mt-1 text-[10px] font-semibold uppercase leading-4 tracking-[0.14em] text-[#c2c6d6]/70">{PRODUCT_DESCRIPTION}</div>
        </div>
      </div>
      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm font-medium transition",
                active ? "border-r-2 border-primary bg-primary/10 text-primary" : "text-[#c2c6d6] hover:bg-primary/10 hover:text-primary",
              )}
              onClick={() => setView(item.id)}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </button>
          );
        })}
      </nav>
      <Button className="h-11 w-full rounded-lg" onClick={onRecalculate}>
        <RefreshCw className="h-4 w-4" />
        Recalculate Risk
      </Button>
    </aside>
  );
}

function TopBar({
  address,
  setAddress,
  onAnalyze,
  onAction,
  loading,
}: {
  address: string;
  setAddress: (value: string) => void;
  onAnalyze: () => void;
  onAction: (action: string) => void;
  loading: boolean;
}) {
  return (
    <header className="fixed right-0 top-0 z-40 flex h-16 w-full items-center justify-between border-b border-white/10 bg-[#031427]/55 px-4 backdrop-blur-xl md:w-[calc(100%-280px)] md:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#c2c6d6]" />
          <Input
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            className="rounded-lg border-white/10 bg-[#0b1c30] pl-10"
            placeholder="Search a city, address, or coordinates"
            onKeyDown={(event) => {
              if (event.key === "Enter") onAnalyze();
            }}
          />
        </div>
        <Button className="hidden h-10 md:inline-flex" onClick={onAnalyze} disabled={loading}>
          <Activity className={cn("h-4 w-4", loading && "animate-spin")} />
          {loading ? "Analyzing" : "Analyze"}
        </Button>
      </div>
      <div className="flex items-center gap-2 md:gap-4">
        <button className="hidden items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary transition hover:bg-primary/20 md:flex" onClick={() => onAction("export")}>
          <Download className="h-4 w-4" />
          Export Report
        </button>
      </div>
    </header>
  );
}

function NoticeBar({ notice, onClose }: { notice: NonNullable<Notice>; onClose: () => void }) {
  return (
    <div
      className={cn(
        "mb-4 flex items-center justify-between rounded-lg border px-4 py-3 text-sm",
        notice.tone === "success" && "border-[#4edea3]/30 bg-[#4edea3]/10 text-[#6ffbbe]",
        notice.tone === "warning" && "border-[#ff5451]/30 bg-[#ff5451]/10 text-[#ffb4ab]",
        notice.tone === "info" && "border-primary/30 bg-primary/10 text-primary",
      )}
    >
      <span>{notice.text}</span>
      <button className="font-bold" onClick={onClose}>Dismiss</button>
    </div>
  );
}

function HubView({ analysis, portfolioData, chartRange, setChartRange, onAnalyze }: { analysis: Analysis | null; portfolioData: PortfolioAnalytics | null; chartRange: "1Y" | "5Y" | "MAX"; setChartRange: (range: "1Y" | "5Y" | "MAX") => void; onAnalyze: () => void }) {
  const projectionRef = useRef<HTMLDivElement | null>(null);
  const [projectionActive, setProjectionActive] = useState(false);
  const summary = portfolioData?.summary;
  const score = summary?.portfolio_risk_index ?? analysis?.investment_risk ?? 0;
  const floodExposure = summary?.flood_exposure ?? analysis?.flood_risk ?? 0;
  const modelScore = summary?.prediction_model_score ?? analysis?.ml_property_risk_score ?? 0;
  const alpha = summary?.avg_climate_alpha ?? analysis?.climate_alpha_score ?? 0;

  function viewProjection() {
    setChartRange("MAX");
    setProjectionActive(true);
    window.requestAnimationFrame(() => {
      projectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  return (
    <div className="space-y-6">
      <section className="glass relative overflow-hidden rounded-xl p-8">
        <div className="data-grid-overlay absolute inset-0 opacity-70" />
        <div className="relative z-10 max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            <span className="h-2 w-2 rounded-full bg-primary pulse-node" />
            Live investment intelligence
          </div>
          <h1 className="text-4xl font-extrabold leading-tight text-white md:text-6xl">Climate risk underwriting for real estate decisions</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-[#c2c6d6]">Analyze any property, understand the drivers of physical climate risk, and turn the result into an investment-ready report.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button className="h-12 px-7" onClick={onAnalyze}>Analyze Property</Button>
            <button className="rounded-lg border border-white/15 px-7 py-3 font-semibold text-white transition hover:bg-white/5" onClick={viewProjection}>View Projection</button>
          </div>
        </div>
      </section>
      <div className="grid gap-4 md:grid-cols-4">
        <Kpi label="Portfolio Risk Index" value={`${score}`} delta={summary?.total_assets ? recommendation(score) : "No analyzed assets"} tone={score >= 70 ? "danger" : score >= 45 ? "warn" : "good"} />
        <Kpi label="Flood Exposure" value={`${floodExposure}%`} delta="Average analyzed flood risk" tone={floodExposure >= 70 ? "danger" : floodExposure >= 45 ? "warn" : "good"} />
        <Kpi label="Prediction Model" value={`${modelScore}`} delta="Average XGBoost score" tone="primary" />
        <Kpi label="Climate Alpha" value={`${alpha}`} delta="Average analyzed trend" tone={alpha < 0 ? "danger" : "good"} />
      </div>
      <div ref={projectionRef} className={cn("scroll-mt-20 grid gap-6 rounded-xl transition lg:grid-cols-[1.2fr_.8fr]", projectionActive && "ring-1 ring-primary/60")}>
        <ChartCard title="Risk Trend Projection" range={chartRange} setRange={setChartRange} portfolioData={portfolioData} />
        <ActivityFeed items={portfolioData?.activity ?? []} />
      </div>
    </div>
  );
}

function ScanView(props: {
  analysis: Analysis | null;
  loading: boolean;
  lat: string;
  lon: string;
  address: string;
  setLat: (value: string) => void;
  setLon: (value: string) => void;
  setAddress: (value: string) => void;
  selectedLocation: SelectedLocation | null;
  selectLocation: (location: SelectedLocation) => void;
  useTypedLocation: () => void;
  resolvingLocation: boolean;
  runAnalysis: (next?: SelectedLocation) => Promise<void>;
  comparison: Analysis[];
  mapLayers: boolean;
  setMapLayers: (value: boolean) => void;
}) {
  const { analysis, loading } = props;
  return (
    <div className="grid gap-6 xl:grid-cols-[.9fr_1.1fr]">
      <section className="space-y-6">
        <div>
          <h2 className="text-3xl font-semibold text-primary">Property Scan</h2>
          <p className="mt-2 text-sm text-[#c2c6d6]">Analyze site-specific vulnerability using hyper-local climate models.</p>
        </div>
        <div className="glass rounded-xl p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <LabeledInput label="Street Address / City" value={props.address} onChange={props.setAddress} />
            <div className="grid grid-cols-2 gap-3">
              <LabeledInput label="Latitude" value={props.lat} onChange={props.setLat} mono />
              <LabeledInput label="Longitude" value={props.lon} onChange={props.setLon} mono />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              className="rounded border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary/20 disabled:opacity-60"
              onClick={props.useTypedLocation}
              disabled={props.resolvingLocation}
            >
            {props.resolvingLocation ? "Finding location" : "Use this location"}
            </button>
            <span className="text-xs text-[#c2c6d6]">Type any place name, paste coordinates, select from the list, or click the map.</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
            {locationCatalog.slice(0, 8).map((item) => (
              <button
                key={item.label}
                className={cn(
                  "rounded border bg-[#0b1c30]/70 px-3 py-2 text-xs transition hover:border-primary hover:text-primary",
                  props.selectedLocation?.label === item.label ? "border-primary text-primary" : "border-white/10 text-[#c2c6d6]",
                )}
                onClick={() => props.selectLocation(item)}
              >
                {item.label}
              </button>
            ))}
          </div>
          {props.selectedLocation && (
            <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm text-[#c2c6d6]">
              Current map location: <span className="font-semibold text-primary">{props.selectedLocation.label}</span>{" "}
              <span className="font-mono">({props.selectedLocation.lat.toFixed(4)}, {props.selectedLocation.lon.toFixed(4)})</span>
            </div>
          )}
          <Button className="mt-4 h-12 w-full rounded-xl" onClick={() => void props.runAnalysis()} disabled={loading}>
            <Activity className={cn("h-4 w-4", (loading || props.resolvingLocation) && "animate-spin")} />
            {loading ? "Analyzing climate risk" : props.resolvingLocation ? "Finding location" : "Analyze selected location"}
          </Button>
        </div>
        <div className="glass relative h-[420px] overflow-hidden rounded-xl">
          <MapPanel analysis={analysis} selectedLocation={props.selectedLocation} onLocationSelect={props.selectLocation} showBasemap={props.mapLayers} />
          <div className="absolute right-4 top-4 flex flex-col gap-2">
            <MapButton title="Zoom in" onClick={() => getClimateRiskMap()?.zoomIn()} icon={<Plus className="h-4 w-4" />} />
            <MapButton title="Zoom out" onClick={() => getClimateRiskMap()?.zoomOut()} icon={<Minus className="h-4 w-4" />} />
            <MapButton title="Toggle basemap" active={props.mapLayers} onClick={() => props.setMapLayers(!props.mapLayers)} icon={<Layers className="h-4 w-4" />} />
          </div>
          <div className="pointer-events-none absolute left-4 top-4 rounded border border-white/10 bg-[#26364a]/80 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary backdrop-blur-md">
            {props.mapLayers ? "Map labels on" : "Risk grid"}
          </div>
          {!props.mapLayers && <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#ff5451]/10 via-transparent to-primary/10 mix-blend-screen" />}
          <div className="absolute bottom-4 left-4 w-52 rounded-lg border border-white/10 bg-[#26364a]/80 p-4 backdrop-blur-md">
            <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c2c6d6]">Risk Intensity</div>
            <div className="h-2 rounded-full bg-gradient-to-r from-[#4edea3] via-[#ffb3ad] to-[#ff5451]" />
            <div className="mt-2 flex justify-between text-[10px] text-[#c2c6d6]"><span>LOW</span><span>MAX</span></div>
            <div className="mt-3 text-[10px] leading-4 text-[#c2c6d6]/80">Click anywhere on the map to analyze a custom property point.</div>
          </div>
        </div>
      </section>
      <section className="space-y-6">
        {loading ? <LoadingPanel /> : <ResultsPanel analysis={analysis} />}
        <ComparisonPanel comparison={props.comparison} />
      </section>
    </div>
  );
}

function ResultsPanel({ analysis }: { analysis: Analysis | null }) {
  const display = analysis ?? {
    location: "Awaiting property scan",
    flood_risk: 0,
    heat_risk: 0,
    wind_risk: 0,
    investment_risk: 0,
    livability_score: 0,
    climate_alpha_score: 0,
    insurance_premium_estimate: 0,
    trend: [],
  };
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c2c6d6]">Analysis Completed</p>
          <h3 className="mt-1 text-2xl font-semibold text-white">{display.location}</h3>
        </div>
        <button className="flex items-center gap-2 text-sm font-bold text-primary hover:underline" onClick={() => void downloadAnalysisPdf(analysis)}>
          <Download className="h-4 w-4" />
          Download Full PDF
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Kpi label="Risk Profile" value={recommendation(display.investment_risk)} delta={`${display.investment_risk}/100 composite`} tone={display.investment_risk >= 70 ? "danger" : display.investment_risk >= 45 ? "warn" : "good"} />
        <Kpi label="Livability Index" value={`${display.livability_score}/100`} delta="Occupier resilience" tone="primary" />
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <RiskMini label="Flood" value={display.flood_risk} />
        <RiskMini label="Heat" value={display.heat_risk} />
        <RiskMini label="Wind" value={display.wind_risk} />
        <RiskMini label="Alpha" value={display.climate_alpha_score} />
      </div>
      <div className="glass rounded-xl border-l-4 border-primary p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-full bg-primary/10 p-3 text-primary"><Shield className="h-5 w-5" /></div>
          <div>
            <p className="text-xs text-[#c2c6d6]">Investment Recommendation</p>
            <p className="text-lg font-semibold text-primary">{recommendation(display.investment_risk)}</p>
          </div>
        </div>
        <p className="text-sm leading-6 text-[#c2c6d6]">
          Composite climate exposure is priced from flood, heat, wind, and ML property-risk signals. Insurance premium estimate is ${formatCurrency(display.insurance_premium_estimate)} with climate alpha at {display.climate_alpha_score}.
        </p>
      </div>
      <BreakdownTable analysis={analysis} />
    </div>
  );
}

function PortfolioView(props: {
  analytics: PortfolioAnalytics | null;
  rows: PortfolioInventoryItem[];
  loading: boolean;
  filter: "all" | "high";
  setFilter: (value: "all" | "high") => void;
  sortDesc: boolean;
  setSortDesc: (value: boolean) => void;
  onExport: () => void;
  onAssetAction: (asset: string) => void;
}) {
  const summary = props.analytics?.summary;
  const totalAssets = summary?.total_assets ?? 0;
  const highRiskAssets = summary?.high_risk_assets ?? 0;
  const avgRisk = summary?.avg_risk_score ?? 0;
  const climateExposure = summary?.climate_exposure ?? 0;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Kpi label="Total Assets" value={`${totalAssets}`} delta={props.loading ? "Loading analyses" : "Analyzed properties"} tone="primary" />
        <Kpi label="High Risk Assets" value={`${highRiskAssets}`} delta="Investment risk >= 70" tone={highRiskAssets > 0 ? "danger" : "good"} />
        <Kpi label="Avg. Risk Score" value={`${avgRisk}`} delta="Mean analyzed investment risk" tone={avgRisk >= 70 ? "danger" : avgRisk >= 45 ? "warn" : "good"} />
        <Kpi label="Climate Exposure" value={`${climateExposure}`} delta="Sum of analyzed risk points" tone={climateExposure > 0 ? "warn" : "good"} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
        <HeatmapMatrix cells={props.analytics?.matrix ?? []} />
        <ExposureDonut exposure={props.analytics?.exposure ?? { low: 0, medium: 0, high: 0 }} />
      </div>
      <div className="glass overflow-hidden rounded-xl">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 p-5 md:flex-row md:items-center">
          <div>
            <h3 className="text-xl font-semibold text-white">Portfolio Inventory</h3>
            <p className="mt-1 text-sm text-[#c2c6d6]">Comparative risk analysis across registered holdings</p>
          </div>
          <div className="flex gap-2">
            <button className={cn("flex items-center gap-2 rounded-lg border px-4 py-2 text-sm", props.filter === "high" ? "border-primary bg-primary/10 text-primary" : "border-white/10 text-[#c2c6d6]")} onClick={() => props.setFilter(props.filter === "high" ? "all" : "high")}>
              <Filter className="h-4 w-4" />
              {props.filter === "high" ? "High Risk" : "All Assets"}
            </button>
            <button className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm text-[#c2c6d6] hover:bg-white/5" onClick={() => props.setSortDesc(!props.sortDesc)}>
              <SlidersHorizontal className="h-4 w-4" />
              Sort
            </button>
            <button className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-4 py-2 text-sm text-primary" onClick={props.onExport}>
              <Download className="h-4 w-4" />
              Export
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0b1c30]/70 text-xs uppercase tracking-[0.16em] text-[#c2c6d6]">
              <tr><th className="px-6 py-4">Property Name</th><th className="px-6 py-4">Location</th><th className="px-6 py-4">Investment Risk</th><th className="px-6 py-4 text-center">Flood Risk</th><th className="px-6 py-4 text-center">Livability</th><th className="px-6 py-4 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {props.rows.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-[#c2c6d6]" colSpan={6}>
                    No analyzed properties yet. Run a property scan to populate portfolio inventory.
                  </td>
                </tr>
              )}
              {props.rows.map((row) => (
                <tr key={row.property_id} className="transition hover:bg-primary/5">
                  <td className="px-6 py-5"><div className="font-semibold text-white">{row.name}</div><div className="mt-1 text-xs text-[#c2c6d6]/70">Analyzed Property</div></td>
                  <td className="px-6 py-5 text-[#c2c6d6]"><MapPin className="mr-1 inline h-4 w-4" />{row.location}</td>
                  <td className="px-6 py-5"><RiskBar value={row.investment_risk} /></td>
                  <td className="px-6 py-5 text-center"><span className="rounded bg-primary/10 px-2 py-1 text-xs text-primary">{row.flood_risk}/100</span></td>
                  <td className="px-6 py-5 text-center text-lg font-bold text-white">{row.livability_score}</td>
                  <td className="px-6 py-5 text-right"><button className="rounded p-2 text-[#c2c6d6] hover:bg-primary/10 hover:text-primary" onClick={() => props.onAssetAction(row.location)} title={`Open actions for ${row.location}`}><MoreVertical className="h-4 w-4" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ReportView({ analysis, onDownload, onRegenerate }: { analysis: Analysis | null; onDownload: () => void; onRegenerate: () => void }) {
  const score = analysis?.investment_risk ?? 0;
  const finalRecommendation = analysis ? recommendation(score) : "Pending";
  const finalRating = analysis ? climateRating(score, analysis.climate_alpha_score) : "No Analysis";
  const finalRationale = analysis
    ? finalAssessmentText(analysis)
    : "Run a property scan to generate a final AI assessment from analyzed climate risk data.";
  return (
    <div className="space-y-8">
      <div className="sticky top-16 z-20 flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#000f21]/85 p-4 backdrop-blur-md md:flex-row md:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/20 p-2 text-primary"><FileText className="h-5 w-5" /></div>
          <div><h2 className="text-xl font-semibold text-white">{analysis ? `${analysis.location} Climate Assessment` : "Executive Climate Report"}</h2><p className="text-sm text-[#c2c6d6]">Confidential • NVIDIA report engine • Physical risk review</p></div>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 rounded-full border border-white/15 px-5 py-2 text-sm text-primary hover:bg-primary/10" onClick={onRegenerate}><RefreshCw className="h-4 w-4" />Regenerate Report</button>
          <Button className="rounded-full px-5" onClick={onDownload}><Download className="h-4 w-4" />Download PDF</Button>
        </div>
      </div>
      <section className="glass rounded-2xl p-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_260px]">
          <div>
            <span className="mb-3 block text-xs font-semibold uppercase tracking-[0.22em] text-primary">Section 01</span>
            <h3 className="text-3xl font-semibold text-white">Executive Summary</h3>
            <pre className="mt-5 whitespace-pre-wrap text-sm leading-7 text-[#c2c6d6]">{analysis?.report ?? "Run a property scan to populate the NVIDIA-generated investment report."}</pre>
          </div>
          <div className="flex flex-col items-center justify-center">
            <Gauge score={score} />
            <p className="mt-4 text-center text-sm italic text-[#c2c6d6]">Aggregated risk weight based on weather and ML signals.</p>
          </div>
        </div>
      </section>
      <section>
        <span className="mb-3 block text-xs font-semibold uppercase tracking-[0.22em] text-primary">Section 02</span>
        <h3 className="mb-5 text-3xl font-semibold text-white">Climate Risk Breakdown</h3>
        <div className="grid gap-5 md:grid-cols-3">
          <RiskDetail title="Inundation & Flood" score={analysis?.flood_risk ?? 0} icon={<Waves className="h-5 w-5" />} />
          <RiskDetail title="Thermal Stress" score={analysis?.heat_risk ?? 0} icon={<Activity className="h-5 w-5" />} />
          <RiskDetail title="Wind Exposure" score={analysis?.wind_risk ?? 0} icon={<Shield className="h-5 w-5" />} />
        </div>
      </section>
      <section className="glass rounded-2xl p-8 text-center">
        <span className="mb-3 block text-xs font-semibold uppercase tracking-[0.3em] text-primary">Final AI Assessment</span>
        <h3 className="text-5xl font-bold text-white">{finalRecommendation.toUpperCase()} - {finalRating}</h3>
        <p className="mx-auto mt-4 max-w-2xl text-[#c2c6d6]">{finalRationale}</p>
        {analysis && (
          <div className="mx-auto mt-6 grid max-w-3xl gap-3 text-left sm:grid-cols-3">
            <RiskStat label="Composite" value={analysis.investment_risk} />
            <RiskStat label="Livability" value={analysis.livability_score} />
            <RiskStat label="Alpha" value={analysis.climate_alpha_score} />
          </div>
        )}
      </section>
    </div>
  );
}

function climateRating(score: number, alpha: number) {
  if (score >= 75) return alpha < 0 ? "High Risk Deteriorating" : "High Risk Watch";
  if (score >= 55) return alpha < 0 ? "Elevated Risk Deteriorating" : "Elevated Risk Stable";
  if (score >= 35) return alpha < 0 ? "Moderate Risk Watch" : "Moderate Risk Improving";
  return alpha < 0 ? "Low Risk Watch" : "Low Risk Improving";
}

function finalAssessmentText(analysis: Analysis) {
  const dominantRisk = [
    ["flood", analysis.flood_risk],
    ["heat", analysis.heat_risk],
    ["wind", analysis.wind_risk],
  ].sort((a, b) => Number(b[1]) - Number(a[1]))[0];
  const alphaDirection = analysis.climate_alpha_score < 0 ? "worsening" : analysis.climate_alpha_score > 0 ? "improving" : "stable";
  return `${analysis.location} is rated ${recommendation(analysis.investment_risk)} with a ${analysis.investment_risk}/100 composite investment risk score. The dominant exposure is ${dominantRisk[0]} risk at ${dominantRisk[1]}/100, while the 7-day climate alpha is ${analysis.climate_alpha_score}, indicating a ${alphaDirection} short-term risk trend.`;
}

function SettingsView({ onNotice }: { onNotice: (notice: Notice) => void }) {
  const [llm, setLlm] = useState(true);
  const [weather, setWeather] = useState(true);
  const [animations, setAnimations] = useState(true);
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <h2 className="text-3xl font-semibold text-white">Settings</h2>
      {[
        ["WeatherAI integration", weather, setWeather],
        ["NVIDIA report generation", llm, setLlm],
        ["Interface animations", animations, setAnimations],
      ].map(([label, value, setter]) => (
        <div key={label as string} className="glass flex items-center justify-between rounded-xl p-5">
          <div><div className="font-semibold text-white">{label as string}</div><div className="mt-1 text-sm text-[#c2c6d6]">Runtime control for local product testing.</div></div>
          <button className={cn("rounded-full px-4 py-2 text-sm font-semibold", value ? "bg-primary text-primary-foreground" : "bg-white/10 text-[#c2c6d6]")} onClick={() => (setter as (value: boolean) => void)(!(value as boolean))}>{value ? "Enabled" : "Disabled"}</button>
        </div>
      ))}
      <Button onClick={() => onNotice({ tone: "success", text: "Settings saved for this browser session." })}>Save Settings</Button>
    </div>
  );
}

function formatCurrency(value: number) {
  return `$${Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

function Kpi({ label, value, delta, tone }: { label: string; value: string; delta: string; tone: "primary" | "good" | "warn" | "danger" }) {
  const color = tone === "good" ? "text-[#4edea3]" : tone === "danger" ? "text-[#ff5451]" : tone === "warn" ? "text-[#ffb3ad]" : "text-primary";
  return (
    <div className="glass rounded-xl p-5">
      <div className="mb-2 flex justify-between text-xs font-semibold uppercase tracking-[0.16em] text-[#c2c6d6]"><span>{label}</span><Star className={cn("h-4 w-4", color)} /></div>
      <div className="text-4xl font-bold text-white">{value}</div>
      <div className={cn("mt-2 text-sm font-semibold", color)}>{delta}</div>
    </div>
  );
}

function LabeledInput({ label, value, onChange, mono }: { label: string; value: string; onChange: (value: string) => void; mono?: boolean }) {
  return <label className="block"><span className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-[#c2c6d6]">{label}</span><Input value={value} onChange={(event) => onChange(event.target.value)} className={cn("border-0 border-b border-white/15 bg-[#102034] focus:border-primary", mono && "font-mono")} /></label>;
}

function MapButton({ icon, onClick, title, active }: { icon: React.ReactNode; onClick: () => void; title: string; active?: boolean }) {
  return <button title={title} onClick={onClick} className={cn("flex h-10 w-10 items-center justify-center rounded border border-white/15 bg-[#26364a]/80 text-primary backdrop-blur-md transition hover:bg-primary hover:text-primary-foreground", active && "ring-1 ring-primary")}>{icon}</button>;
}

function LoadingPanel() {
  return <div className="glass flex min-h-[500px] flex-col items-center justify-center rounded-xl p-10"><Activity className="h-16 w-16 animate-spin text-primary" /><p className="mt-6 text-lg font-semibold text-primary">Processing Climate Vectors</p><div className="mt-10 h-28 w-full rounded-xl shimmer" /></div>;
}

function RiskMini({ label, value }: { label: string; value: number }) {
  return <div className="glass rounded-lg p-4"><div className="text-xs uppercase tracking-[0.16em] text-[#c2c6d6]">{label}</div><div className={cn("mt-2 text-2xl font-bold", value >= 70 ? "text-[#ff5451]" : value >= 45 ? "text-[#ffb3ad]" : "text-[#4edea3]")}>{value}</div><div className="mt-2 h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-current" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div></div>;
}

function BreakdownTable({ analysis }: { analysis: Analysis | null }) {
  const rows = [
    ["Flooding", `${analysis?.flood_risk ?? 0}/100`, "Rainfall + humidity"],
    ["Heat Stress", `${analysis?.heat_risk ?? 0}/100`, "Temperature + heat index"],
    ["Wind Exposure", `${analysis?.wind_risk ?? 0}/100`, "Wind speed + gusts"],
  ];
  return <div className="glass overflow-hidden rounded-xl"><div className="border-b border-white/10 bg-[#102034]/60 px-6 py-4 font-semibold text-white">Climate Vector Breakdown</div><table className="w-full text-left text-sm"><tbody className="divide-y divide-white/10">{rows.map((row) => <tr key={row[0]} className="hover:bg-primary/5"><td className="px-6 py-4 font-medium text-white">{row[0]}</td><td className="px-6 py-4 font-mono text-primary">{row[1]}</td><td className="px-6 py-4 text-[#c2c6d6]">{row[2]}</td></tr>)}</tbody></table></div>;
}

function ComparisonPanel({ comparison }: { comparison: Analysis[] }) {
  return <div className="glass rounded-xl p-5"><h3 className="mb-4 font-semibold text-white">Property Comparison</h3>{comparison.length === 0 ? <p className="text-sm text-[#c2c6d6]">Analyze two locations to compare acquisition risk.</p> : <div className="grid gap-3">{comparison.map((item) => <div key={item.property_id} className="rounded-lg border border-white/10 bg-[#0b1c30]/60 p-4"><div className="flex justify-between"><span className="font-semibold text-white">{item.location}</span><span className="text-primary">{recommendation(item.investment_risk)}</span></div><div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs"><RiskStat label="Flood" value={item.flood_risk} /><RiskStat label="Heat" value={item.heat_risk} /><RiskStat label="Wind" value={item.wind_risk} /><RiskStat label="Alpha" value={item.climate_alpha_score} /></div></div>)}</div>}</div>;
}

function RiskStat({ label, value }: { label: string; value: number }) {
  return <div className="rounded bg-black/20 p-2"><div className="text-[#c2c6d6]">{label}</div><div className="mt-1 font-bold text-white">{value}</div></div>;
}

function HeatmapMatrix({ cells }: { cells: Array<number | null> }) {
  const [selected, setSelected] = useState<number | null>(null);
  const displayCells = cells.length ? cells : Array.from({ length: 15 }, () => null as number | null);
  const selectedRisk = selected === null ? null : displayCells[selected];
  return <div className="glass rounded-xl p-5"><div className="mb-5 flex items-center justify-between"><h3 className="text-lg font-semibold text-white">Regional Risk Exposure Matrix</h3><span className="text-xs text-primary">{selectedRisk === null || selectedRisk === undefined ? "Select an analyzed cell" : `Selected risk ${selectedRisk}`}</span></div><div className="grid grid-cols-5 gap-1">{displayCells.map((cell, index) => <button key={index} disabled={cell === null} className={cn("h-14 rounded text-xs font-bold text-white transition", cell === null ? "cursor-not-allowed bg-white/5 text-[#c2c6d6]/40" : "hover:scale-105", cell !== null && cell >= 80 ? "bg-[#93000a]" : cell !== null && cell >= 60 ? "bg-[#ff5451]" : cell !== null && cell >= 35 ? "bg-[#eab308]" : cell !== null ? "bg-[#00a572]" : "", selected === index && "ring-2 ring-primary")} title={cell === null ? "No analyzed property for this cell" : `Risk ${cell}`} onClick={() => setSelected(index)}>{cell ?? "--"}</button>)}</div></div>;
}

function ExposureDonut({ exposure }: { exposure: PortfolioAnalytics["exposure"] }) {
  const total = exposure.low + exposure.medium + exposure.high;
  const circumference = 440;
  const low = total ? (exposure.low / total) * circumference : 0;
  const medium = total ? (exposure.medium / total) * circumference : 0;
  const high = total ? (exposure.high / total) * circumference : 0;
  return <div className="glass rounded-xl p-5"><h3 className="mb-5 text-lg font-semibold text-white">Portfolio Exposure</h3><div className="relative mx-auto h-48 w-48"><svg className="h-full w-full -rotate-90"><circle cx="96" cy="96" r="70" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="24" /><circle cx="96" cy="96" r="70" fill="none" stroke="#4edea3" strokeWidth="24" strokeDasharray={`${low} ${circumference - low}`} /><circle cx="96" cy="96" r="70" fill="none" stroke="#eab308" strokeWidth="24" strokeDasharray={`${medium} ${circumference - medium}`} strokeDashoffset={-low} /><circle cx="96" cy="96" r="70" fill="none" stroke="#ff5451" strokeWidth="24" strokeDasharray={`${high} ${circumference - high}`} strokeDashoffset={-(low + medium)} /></svg><div className="absolute inset-0 flex flex-col items-center justify-center"><div className="text-4xl font-bold text-white">{total}</div><div className="text-xs uppercase text-[#c2c6d6]">Assets</div></div></div><div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs text-[#c2c6d6]"><span>Low {exposure.low}</span><span>Med {exposure.medium}</span><span>High {exposure.high}</span></div></div>;
}

function RiskBar({ value }: { value: number }) {
  return <div className="flex items-center gap-2"><div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10"><div className={cn("h-full", value >= 70 ? "bg-[#ff5451]" : value >= 45 ? "bg-[#ffb3ad]" : "bg-[#4edea3]")} style={{ width: `${value}%` }} /></div><span className={cn("font-mono text-xs", value >= 70 ? "text-[#ff5451]" : value >= 45 ? "text-[#ffb3ad]" : "text-[#4edea3]")}>{value >= 70 ? "Critical" : value >= 45 ? "Moderate" : "Low"}</span></div>;
}

function ChartCard({ title, range, setRange, portfolioData }: { title: string; range: "1Y" | "5Y" | "MAX"; setRange: (range: "1Y" | "5Y" | "MAX") => void; portfolioData: PortfolioAnalytics | null }) {
  const data = portfolioData?.risk_trend ?? [];
  return <div className="glass rounded-xl p-5"><div className="mb-5 flex items-end justify-between"><div><h3 className="text-lg font-semibold text-white">{title}</h3><p className="text-sm text-[#c2c6d6]">Aggregated from saved property analyses</p></div><div className="flex gap-2">{(["1Y","5Y","MAX"] as const).map((item) => <button key={item} className={cn("rounded px-3 py-1 text-xs font-bold", range === item ? "bg-primary/10 text-primary" : "text-[#c2c6d6] hover:bg-white/5")} onClick={() => setRange(item)}>{item}</button>)}</div></div><div className="h-72">{data.length === 0 ? <div className="flex h-full items-center justify-center rounded-lg border border-white/10 bg-[#0b1c30]/50 text-sm text-[#c2c6d6]">No analyzed risk trend yet. Run a property scan to populate this chart.</div> : <ResponsiveContainer width="100%" height="100%"><AreaChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.08)" /><XAxis dataKey="day" tick={{ fill: "#c2c6d6", fontSize: 11 }} /><YAxis tick={{ fill: "#c2c6d6", fontSize: 11 }} /><Tooltip contentStyle={{ background: "#102034", border: "1px solid rgba(255,255,255,.1)" }} /><Area type="monotone" dataKey="investment_risk" stroke="#adc6ff" fill="#adc6ff33" /></AreaChart></ResponsiveContainer>}</div></div>;
}

function ActivityFeed({ items }: { items: PortfolioAnalytics["activity"] }) {
  return <div className="glass rounded-xl p-5"><h3 className="mb-4 text-lg font-semibold text-white">Risk Activity Feed</h3><div className="space-y-3">{items.length === 0 ? <div className="rounded-lg border border-white/10 bg-[#0b1c30]/60 p-4 text-sm text-[#c2c6d6]">No analysis activity yet.</div> : items.map((item) => <div key={`${item.created_at}-${item.title}`} className={cn("rounded-lg border-l-4 bg-[#0b1c30]/60 p-3", item.tone === "warning" ? "border-[#ff5451]" : item.tone === "success" ? "border-[#4edea3]" : "border-primary")}><div className="font-semibold text-white">{item.title}</div><div className="mt-1 text-xs text-[#c2c6d6]">{item.text}</div></div>)}</div></div>;
}

function Gauge({ score }: { score: number }) {
  const circumference = 282.7;
  return <div className="relative h-48 w-48"><svg className="h-full w-full -rotate-90" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="8" /><circle cx="50" cy="50" r="45" fill="none" stroke={score >= 70 ? "#ff5451" : score >= 45 ? "#ffb3ad" : "#4edea3"} strokeWidth="8" strokeDasharray={circumference} strokeDashoffset={circumference - (score / 100) * circumference} /></svg><div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-4xl font-bold text-white">{score}</span><span className="text-xs font-semibold text-[#c2c6d6]">RISK</span></div></div>;
}

function RiskDetail({ title, score, icon }: { title: string; score: number; icon: React.ReactNode }) {
  return <div className="glass rounded-2xl p-6 transition hover:-translate-y-0.5"><div className="mb-5 flex items-start justify-between"><div className="rounded-lg bg-primary/10 p-3 text-primary">{icon}</div><span className={cn("font-mono text-sm", score >= 70 ? "text-[#ff5451]" : score >= 45 ? "text-[#ffb3ad]" : "text-[#4edea3]")}>{score}/100</span></div><h4 className="mb-3 text-xl font-semibold text-white">{title}</h4><p className="text-sm leading-6 text-[#c2c6d6]">Current exposure based on the latest structured property scan and seven-day weather intelligence.</p><div className="mt-5 h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-current" style={{ width: `${score}%` }} /></div></div>;
}

function getClimateRiskMap(): { zoomIn: () => void; zoomOut: () => void } | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { climateRiskMap?: { zoomIn: () => void; zoomOut: () => void } }).climateRiskMap;
}
