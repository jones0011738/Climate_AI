"use client";

import dynamic from "next/dynamic";
import type { Analysis } from "@/lib/api";

const LeafletMap = dynamic(() => import("@/components/map-view"), { ssr: false });

export type SelectedLocation = {
  label: string;
  lat: number;
  lon: number;
};

export function MapPanel({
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
  return (
    <div className="h-[420px] overflow-hidden rounded-lg border border-border">
      <LeafletMap analysis={analysis} selectedLocation={selectedLocation} onLocationSelect={onLocationSelect} showBasemap={showBasemap} />
    </div>
  );
}
