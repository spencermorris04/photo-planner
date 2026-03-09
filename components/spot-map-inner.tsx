"use client";

import "leaflet/dist/leaflet.css";

import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";

import type { PhotoRating } from "@/lib/types";

export type MapSpot = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  morning: { score: number; rating: PhotoRating } | null;
  evening: { score: number; rating: PhotoRating } | null;
};

const RATING_COLORS: Record<PhotoRating, { border: string; bg: string; text: string }> = {
  Excellent: { border: "#0284c7", bg: "#e0f2fe", text: "#0369a1" },
  Good:      { border: "#16a34a", bg: "#dcfce7", text: "#15803d" },
  Fair:      { border: "#d97706", bg: "#fef3c7", text: "#b45309" },
  Poor:      { border: "#dc2626", bg: "#fee2e2", text: "#b91c1c" },
};

const NEUTRAL = { border: "#cbd5e1", bg: "#f1f5f9", text: "#64748b" };

function markerIcon(spot: MapSpot): L.DivIcon {
  const best =
    spot.morning && spot.evening
      ? spot.morning.score >= spot.evening.score
        ? spot.morning
        : spot.evening
      : (spot.morning ?? spot.evening);

  const c = best ? RATING_COLORS[best.rating] ?? NEUTRAL : NEUTRAL;
  const label = best ? String(best.score) : "–";

  return L.divIcon({
    html: `<div style="
      width:38px;height:38px;border-radius:50%;
      background:${c.bg};border:3px solid ${c.border};
      box-shadow:0 2px 10px rgba(0,0,0,0.22),0 0 0 2px rgba(255,255,255,0.7);
      display:flex;align-items:center;justify-content:center;
      color:${c.text};font-weight:800;font-size:13px;
      font-family:system-ui,sans-serif;letter-spacing:-0.5px;
    ">${label}</div>`,
    className: "",
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -22],
  });
}

function FitBounds({ positions }: { positions: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length === 0) return;
    if (positions.length === 1) {
      map.setView(positions[0], 11);
    } else {
      map.fitBounds(L.latLngBounds(positions), { padding: [48, 48], maxZoom: 13 });
    }
  }, [map, positions]);
  return null;
}

function RatingRow({
  label,
  data,
}: {
  label: string;
  data: { score: number; rating: PhotoRating } | null;
}) {
  if (!data) return null;
  const c = RATING_COLORS[data.rating] ?? NEUTRAL;
  return (
    <div className="flex items-center justify-between gap-6 py-1">
      <span style={{ color: "#64748b", fontSize: "0.75rem" }}>{label}</span>
      <span
        style={{
          background: c.bg,
          color: c.text,
          border: `1px solid ${c.border}`,
          borderRadius: "6px",
          padding: "0.1rem 0.45rem",
          fontSize: "0.75rem",
          fontWeight: 700,
        }}
      >
        {data.score} · {data.rating}
      </span>
    </div>
  );
}

export default function SpotMapInner({
  spots,
  selectedDate,
}: {
  spots: MapSpot[];
  selectedDate: string | null;
}) {
  const positions: [number, number][] = spots.map((s) => [s.lat, s.lng]);

  return (
    <MapContainer
      center={positions[0] ?? [20, 0]}
      zoom={4}
      style={{ height: "100%", width: "100%", borderRadius: "inherit" }}
      zoomControl={true}
      attributionControl={false}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <FitBounds positions={positions} />
      {spots.map((spot) => (
        <Marker key={spot.id} position={[spot.lat, spot.lng]} icon={markerIcon(spot)}>
          <Popup>
            <div style={{ minWidth: "160px", fontFamily: "system-ui, sans-serif" }}>
              <p style={{ fontWeight: 700, fontSize: "0.875rem", color: "#0f172a", marginBottom: "0.5rem" }}>
                {spot.name}
              </p>
              {selectedDate ? (
                <p style={{ fontSize: "0.7rem", color: "#64748b", marginBottom: "0.4rem" }}>
                  {new Date(selectedDate + "T12:00:00").toLocaleDateString(undefined, {
                    weekday: "short", month: "short", day: "numeric",
                  })}
                </p>
              ) : null}
              {!spot.morning && !spot.evening ? (
                <p style={{ fontSize: "0.75rem", color: "#64748b" }}>No forecast data</p>
              ) : null}
              <RatingRow label="Morning" data={spot.morning} />
              <RatingRow label="Evening" data={spot.evening} />
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
