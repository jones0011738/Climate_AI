"use client";

import { useEffect } from "react";
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import type { Analysis } from "@/lib/api";
import type { SelectedLocation } from "@/components/map-panel";

const icon = L.divIcon({
  className: "climaterisk-map-marker",
  html: "<span></span>",
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

export default function MapView({
  analysis,
  selectedLocation,
  onLocationSelect,
  showBasemap,
}: {
  analysis: Analysis | null;
  selectedLocation: SelectedLocation | null;
  onLocationSelect: (location: SelectedLocation) => void;
  showBasemap: boolean;
}) {
  const center: [number, number] = selectedLocation
    ? [selectedLocation.lat, selectedLocation.lon]
    : analysis
      ? [analysis.lat, analysis.lon]
      : [12, 20];
  const label = selectedLocation?.label ?? analysis?.location ?? "Select a property";
  const color = analysis && analysis.investment_risk >= 70 ? "#ef4444" : analysis && analysis.investment_risk >= 45 ? "#f59e0b" : "#14b8a6";
  return (
    <MapContainer center={center} zoom={selectedLocation || analysis ? 11 : 3} scrollWheelZoom attributionControl={false} className="h-full w-full climaterisk-map-surface">
      {showBasemap && (
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="/api/osm-tile/{z}/{x}/{y}"
          tileSize={256}
        />
      )}
      <MapRecenter center={center} />
      <MapZoomBridge />
      <MapClickSelect onLocationSelect={onLocationSelect} />
      <Marker position={center} icon={icon}>
        <Popup>
          {analysis && analysis.lat === center[0] && analysis.lon === center[1]
            ? `${analysis.location}: ${analysis.investment_risk}/100 investment risk`
            : label}
        </Popup>
      </Marker>
      <Circle interactive={false} center={center} radius={1800} pathOptions={{ color, fillColor: color, fillOpacity: 0.22 }} />
      <Circle interactive={false} center={[center[0] + 0.025, center[1] - 0.02]} radius={1100} pathOptions={{ color: "#f59e0b", fillColor: "#f59e0b", fillOpacity: 0.14 }} />
      <Circle interactive={false} center={[center[0] - 0.02, center[1] + 0.018]} radius={900} pathOptions={{ color: "#14b8a6", fillColor: "#14b8a6", fillOpacity: 0.12 }} />
    </MapContainer>
  );
}

function MapRecenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

function MapClickSelect({ onLocationSelect }: { onLocationSelect: (location: SelectedLocation) => void }) {
  useMapEvents({
    click(event) {
      const lat = Number(event.latlng.lat.toFixed(5));
      const lon = Number(event.latlng.lng.toFixed(5));
      onLocationSelect({ label: `Map point ${lat}, ${lon}`, lat, lon });
    },
  });
  return null;
}

function MapZoomBridge() {
  const map = useMap();
  useEffect(() => {
    (window as Window & { climateRiskMap?: L.Map }).climateRiskMap = map;
    return () => {
      delete (window as Window & { climateRiskMap?: L.Map }).climateRiskMap;
    };
  }, [map]);
  return null;
}
