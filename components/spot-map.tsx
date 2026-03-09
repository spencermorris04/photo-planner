"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";

import type { MapSpot } from "@/components/spot-map-inner";
import type { PhotoPlanResponse, PhotoRating, Spot } from "@/lib/types";

const LeafletMap = dynamic(() => import("@/components/spot-map-inner"), {
  ssr: false,
  loading: () => (
    <div
      className="flex items-center justify-center"
      style={{ height: "100%", background: "#f1f5f9" }}
    >
      <p style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>Loading map…</p>
    </div>
  ),
});

// ── Rating colors (must match spot-map-inner) ──────────────────────────────

const RATING_COLORS: Record<PhotoRating, { border: string; bg: string; text: string }> = {
  Excellent: { border: "#0284c7", bg: "#e0f2fe", text: "#0369a1" },
  Good:      { border: "#16a34a", bg: "#dcfce7", text: "#15803d" },
  Fair:      { border: "#d97706", bg: "#fef3c7", text: "#b45309" },
  Poor:      { border: "#dc2626", bg: "#fee2e2", text: "#b91c1c" },
};

// ── Types ──────────────────────────────────────────────────────────────────

type DayEntry = {
  date: string;
  label: string;
  shortLabel: string;
  spotScores: Record<
    string,
    {
      morning: { score: number; rating: PhotoRating } | null;
      evening: { score: number; rating: PhotoRating } | null;
    } | null
  >;
  /** Best morning/evening across all spots (for summary) */
  topMorning: { score: number; rating: PhotoRating } | null;
  topEvening: { score: number; rating: PhotoRating } | null;
};

// ── Helpers ────────────────────────────────────────────────────────────────

function bestOf(
  a: { score: number; rating: PhotoRating } | null,
  b: { score: number; rating: PhotoRating } | null,
): { score: number; rating: PhotoRating } | null {
  if (!a) return b;
  if (!b) return a;
  return a.score >= b.score ? a : b;
}

function formatDayLabel(dateStr: string): { label: string; shortLabel: string } {
  const d = new Date(dateStr + "T12:00:00");
  return {
    label: d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }),
    shortLabel: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
  };
}

function ScoreDot({ data }: { data: { score: number; rating: PhotoRating } | null }) {
  if (!data) {
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: "22px",
          height: "22px",
          borderRadius: "50%",
          background: "var(--panel-muted)",
          border: "1px solid var(--border)",
          fontSize: "0.6rem",
          color: "var(--text-muted)",
          fontWeight: 600,
        }}
      >
        –
      </span>
    );
  }
  const c = RATING_COLORS[data.rating];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: "22px",
        height: "22px",
        borderRadius: "50%",
        background: c.bg,
        border: `2px solid ${c.border}`,
        fontSize: "0.6rem",
        color: c.text,
        fontWeight: 800,
        letterSpacing: "-0.5px",
      }}
    >
      {data.score}
    </span>
  );
}

// ── Main component ─────────────────────────────────────────────────────────

export function SpotMap({
  spots,
  plan,
  fullHeight = false,
}: {
  spots: Spot[];
  plan: PhotoPlanResponse | null;
  fullHeight?: boolean;
}) {
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

  // Build day list from plan data
  const days = useMemo<DayEntry[]>(() => {
    if (!plan) return [];

    // Collect all unique dates across all spots
    const allDates = [
      ...new Set(plan.spots.flatMap((s) => s.dailyPlans.map((d) => d.date))),
    ].sort();

    return allDates.map((date) => {
      const spotScores: DayEntry["spotScores"] = {};
      let topMorning: { score: number; rating: PhotoRating } | null = null;
      let topEvening: { score: number; rating: PhotoRating } | null = null;

      for (const spotPlan of plan.spots) {
        const dayPlan = spotPlan.dailyPlans.find((d) => d.date === date) ?? null;
        if (dayPlan) {
          const morning = { score: dayPlan.morningWindow.score, rating: dayPlan.morningWindow.rating };
          const evening = { score: dayPlan.eveningWindow.score, rating: dayPlan.eveningWindow.rating };
          spotScores[spotPlan.spot.id] = { morning, evening };
          topMorning = bestOf(topMorning, morning);
          topEvening = bestOf(topEvening, evening);
        } else {
          spotScores[spotPlan.spot.id] = null;
        }
      }

      const { label, shortLabel } = formatDayLabel(date);
      return { date, label, shortLabel, spotScores, topMorning, topEvening };
    });
  }, [plan]);

  // Build map spot data for selected day
  const selectedDay = days[selectedDayIndex] ?? null;

  const mapSpots = useMemo<MapSpot[]>(() => {
    return spots.map((spot) => {
      const scores = selectedDay?.spotScores[spot.id] ?? null;
      return {
        id: spot.id,
        name: spot.name,
        lat: spot.latitude,
        lng: spot.longitude,
        morning: scores?.morning ?? null,
        evening: scores?.evening ?? null,
      };
    });
  }, [spots, selectedDay]);

  const TIMELINE_HEIGHT = 160;

  return (
    <div
      style={
        fullHeight
          ? { display: "flex", flexDirection: "column", height: "100%" }
          : { borderRadius: "12px", border: "1px solid var(--border)", overflow: "hidden", boxShadow: "var(--shadow-sm)" }
      }
    >
      {/* Map */}
      <div
        style={{
          position: "relative",
          flex: fullHeight ? "1 1 0" : "none",
          height: fullHeight ? undefined : "340px",
          minHeight: fullHeight ? 0 : undefined,
        }}
      >
        <LeafletMap spots={mapSpots} selectedDate={selectedDay?.date ?? null} />

        {/* Legend overlay */}
        <div
          style={{
            position: "absolute",
            bottom: "12px",
            left: "12px",
            zIndex: 1000,
            background: "rgba(255,255,255,0.92)",
            backdropFilter: "blur(8px)",
            border: "1px solid var(--border)",
            borderRadius: "8px",
            padding: "0.4rem 0.65rem",
            display: "flex",
            gap: "0.65rem",
            alignItems: "center",
            fontSize: "0.68rem",
            fontWeight: 600,
            boxShadow: "var(--shadow-sm)",
          }}
        >
          {(["Excellent", "Good", "Fair", "Poor"] as PhotoRating[]).map((r) => {
            const c = RATING_COLORS[r];
            return (
              <div key={r} style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                <span
                  style={{
                    width: "8px", height: "8px", borderRadius: "50%",
                    background: c.bg, border: `2px solid ${c.border}`, display: "inline-block",
                  }}
                />
                <span style={{ color: "var(--text-muted)" }}>{r}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Timeline strip */}
      <div
        style={{
          borderTop: "1px solid var(--border)",
          background: "var(--panel)",
          flexShrink: 0,
          height: fullHeight ? `${TIMELINE_HEIGHT}px` : undefined,
          overflow: "hidden",
        }}
      >
        {days.length > 0 ? (
          <>
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-2">
              <p className="section-label">Forecast timeline</p>
              {selectedDay ? (
                <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 500 }}>
                  {selectedDay.label}
                </p>
              ) : null}
            </div>

            {/* Day scroll strip */}
            <div
              className="scroll-x"
              style={{ padding: "0 1rem 0.5rem" }}
            >
              {days.map((day, i) => {
                const active = i === selectedDayIndex;
                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => setSelectedDayIndex(i)}
                    style={{
                      flexShrink: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "0.3rem",
                      borderRadius: "8px",
                      padding: "0.5rem 0.6rem",
                      minWidth: "52px",
                      cursor: "pointer",
                      border: active ? "1.5px solid var(--accent)" : "1.5px solid transparent",
                      background: active ? "var(--accent-soft)" : "var(--panel-muted)",
                      transition: "all 120ms ease",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.62rem",
                        fontWeight: 700,
                        color: active ? "var(--accent-strong)" : "var(--text-muted)",
                        letterSpacing: "0.02em",
                      }}
                    >
                      {day.shortLabel}
                    </span>
                    <ScoreDot data={day.topMorning} />
                    <ScoreDot data={day.topEvening} />
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div style={{ padding: "1rem" }}>
            <p style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>
              Add locations to see the forecast timeline.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
