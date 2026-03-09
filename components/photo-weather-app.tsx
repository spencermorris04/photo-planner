"use client";

import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { AddSpotPanel } from "@/components/add-spot-panel";
import {
  EmptyPlanner,
  GlobalPlanner,
  SpotList,
  SpotPlanCard,
} from "@/components/planner-sections";
import { SpotMap } from "@/components/spot-map";
import { buildSpotId, parseCoordinateInput } from "@/lib/coordinates";
import {
  loadStoredSpots,
  persistStoredSpots,
  removeStoredSpot,
  upsertStoredSpot,
} from "@/lib/storage";
import type { PhotoPlanResponse, PhotoWindow, Spot } from "@/lib/types";

function sortWindows(plan: PhotoPlanResponse | null) {
  if (!plan) return [];

  return plan.spots
    .flatMap((spotPlan) =>
      spotPlan.bestWindows.map((window) => ({
        ...window,
        spotName: spotPlan.spot.name,
        timezone: spotPlan.timezone,
      })),
    )
    .sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      return new Date(left.anchorTime).getTime() - new Date(right.anchorTime).getTime();
    })
    .slice(0, 8) as Array<PhotoWindow & { spotName: string; timezone: string }>;
}

function CameraIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </svg>
  );
}

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
      <path d="M3 21v-5h5" />
    </svg>
  );
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function GridIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
    </svg>
  );
}

function MapIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
      <line x1="8" y1="2" x2="8" y2="18" />
      <line x1="16" y1="6" x2="16" y2="22" />
    </svg>
  );
}

function ChevronIcon({ open, className }: { open: boolean; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 200ms ease" }}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function PhotoWeatherApp() {
  const [savedSpots, setSavedSpots] = useState<Spot[]>([]);
  const [sessionSpot, setSessionSpot] = useState<Spot | null>(null);
  const [plan, setPlan] = useState<PhotoPlanResponse | null>(null);
  const [planStatus, setPlanStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [planError, setPlanError] = useState<string | null>(null);

  const [coordinateInput, setCoordinateInput] = useState("");
  const [coordinateName, setCoordinateName] = useState("");
  const [coordinateError, setCoordinateError] = useState<string | null>(null);
  const [currentName, setCurrentName] = useState("");
  const [geolocationState, setGeolocationState] = useState<string | null>(null);
  const [locale, setLocale] = useState("en-US");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"cards" | "map">("cards");

  useEffect(() => {
    setLocale(window.navigator.language || "en-US");
    setSavedSpots(loadStoredSpots());
  }, []);

  const activeSpots = useMemo(
    () => (sessionSpot ? [...savedSpots, sessionSpot] : savedSpots),
    [savedSpots, sessionSpot],
  );

  const refreshPlan = useCallback(async (spots: Spot[]) => {
    if (!spots.length) {
      setPlan(null);
      setPlanStatus("idle");
      setPlanError(null);
      return;
    }

    setPlanStatus("loading");
    setPlanError(null);

    try {
      const response = await fetch("/api/photo-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spots, days: 16 }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message ?? "Unable to load planner data.");
      }

      startTransition(() => {
        setPlan(data);
        setPlanStatus("ready");
      });
    } catch (error) {
      setPlanStatus("error");
      setPlanError(error instanceof Error ? error.message : "Unable to load planner data.");
    }
  }, []);

  useEffect(() => {
    void refreshPlan(activeSpots);
  }, [activeSpots, refreshPlan]);

  const addSavedSpot = (spot: Spot) => {
    startTransition(() => {
      setSavedSpots((current) => {
        const next = upsertStoredSpot(current, spot);
        persistStoredSpots(next);
        return next;
      });
      setSessionSpot((current) => (current?.id === spot.id ? null : current));
    });
  };

  const removeSpot = (spotId: string) => {
    startTransition(() => {
      setSavedSpots((current) => {
        const next = removeStoredSpot(current, spotId);
        persistStoredSpots(next);
        return next;
      });
    });
  };

  const saveCoordinates = () => {
    const parsed = parseCoordinateInput(coordinateInput);
    if (!parsed) {
      setCoordinateError("Coordinates must look like latitude, longitude.");
      return;
    }

    const name =
      coordinateName.trim() ||
      `Spot ${parsed.latitude.toFixed(3)}, ${parsed.longitude.toFixed(3)}`;
    addSavedSpot({
      id: buildSpotId(name, parsed.latitude, parsed.longitude),
      name,
      latitude: parsed.latitude,
      longitude: parsed.longitude,
      source: "coords",
    });
    setCoordinateInput("");
    setCoordinateName("");
    setCoordinateError(null);
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeolocationState("Geolocation is not available in this browser.");
      return;
    }

    setGeolocationState("Checking location…");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = Number(position.coords.latitude.toFixed(5));
        const longitude = Number(position.coords.longitude.toFixed(5));
        const trimmedName = currentName.trim();
        const spot: Spot = {
          id: buildSpotId(trimmedName || "current-location", latitude, longitude),
          name: trimmedName || "Current location",
          latitude,
          longitude,
          source: "current",
        };

        if (trimmedName) {
          addSavedSpot(spot);
          setSessionSpot(null);
          setGeolocationState("Current location saved.");
        } else {
          setSessionSpot(spot);
          setGeolocationState("Using current location for this session.");
        }
      },
      () => {
        setGeolocationState("Location access was denied. Use exact coordinates instead.");
      },
      { enableHighAccuracy: true, maximumAge: 300000 },
    );
  };

  const globalWindows = sortWindows(plan);
  const issueCount =
    plan?.spots.reduce((count, spotPlan) => count + (spotPlan.issues?.length ?? 0), 0) ?? 0;

  const updatedLabel = plan?.generatedAt
    ? new Intl.DateTimeFormat(locale, {
        hour: "numeric",
        minute: "2-digit",
        month: "short",
        day: "numeric",
      }).format(new Date(plan.generatedAt))
    : null;

  const sidebar = (
    <div className="space-y-3">
      <AddSpotPanel
        coordinateInput={coordinateInput}
        setCoordinateInput={setCoordinateInput}
        coordinateName={coordinateName}
        setCoordinateName={setCoordinateName}
        coordinateError={coordinateError}
        onSaveCoordinates={saveCoordinates}
        currentName={currentName}
        setCurrentName={setCurrentName}
        geolocationState={geolocationState}
        onUseCurrentLocation={useCurrentLocation}
      />
      <SpotList
        savedSpots={savedSpots}
        sessionSpot={sessionSpot}
        onRemove={removeSpot}
        onClearSession={() => setSessionSpot(null)}
      />
    </div>
  );

  return (
    <div className="app-shell flex flex-col" style={{ minHeight: "100vh" }}>
      {/* ── Header ─────────────────────────────────────── */}
      <header className="app-header">
        <div className="px-4 md:px-6" style={{ maxWidth: "100%" }}>
          <div className="flex items-center justify-between gap-4 h-14">
            {/* Left: logo + title */}
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style={{ background: "rgba(14,165,233,0.18)", border: "1px solid rgba(14,165,233,0.28)", color: "#7dd3fc" }}
              >
                <CameraIcon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-semibold leading-tight tracking-tight" style={{ color: "#f1f5f9" }}>
                  Photo Weather
                </h1>
                <p className="hidden sm:block text-xs" style={{ color: "rgba(241,245,249,0.4)" }}>
                  Golden hour planner
                </p>
              </div>
            </div>

            {/* Center: view toggle (only when spots exist) */}
            {activeSpots.length > 0 ? (
              <div
                className="hidden sm:flex items-center gap-0.5 rounded-lg p-1"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}
              >
                <button
                  type="button"
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${viewMode === "cards" ? "button-ghost-light active" : "button-ghost-light"}`}
                  onClick={() => setViewMode("cards")}
                >
                  <GridIcon className="h-3.5 w-3.5" />
                  Cards
                </button>
                <button
                  type="button"
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${viewMode === "map" ? "button-ghost-light active" : "button-ghost-light"}`}
                  onClick={() => setViewMode("map")}
                >
                  <MapIcon className="h-3.5 w-3.5" />
                  Map
                </button>
              </div>
            ) : null}

            {/* Right: meta + actions */}
            <div className="flex items-center gap-2">
              {updatedLabel ? (
                <span className="hidden md:block text-xs" style={{ color: "rgba(241,245,249,0.4)" }}>
                  Updated {updatedLabel}
                </span>
              ) : null}

              {/* Mobile map/cards toggle */}
              {activeSpots.length > 0 ? (
                <button
                  type="button"
                  className="button-ghost-light sm:hidden"
                  style={{ padding: "0.35rem 0.65rem", fontSize: "0.75rem" }}
                  onClick={() => setViewMode(viewMode === "cards" ? "map" : "cards")}
                >
                  {viewMode === "cards" ? <MapIcon className="h-4 w-4" /> : <GridIcon className="h-4 w-4" />}
                </button>
              ) : null}

              {/* Mobile sidebar toggle */}
              <button
                type="button"
                className="button-ghost-light lg:hidden"
                style={{ padding: "0.35rem 0.65rem", fontSize: "0.75rem" }}
                onClick={() => setMobileSidebarOpen((v) => !v)}
              >
                <PlusIcon className="h-4 w-4" />
                <span className="hidden xs:inline">Spots</span>
                <ChevronIcon open={mobileSidebarOpen} className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                className="button-ghost-light"
                style={{ padding: "0.35rem 0.65rem", fontSize: "0.75rem" }}
                data-testid="refresh-button"
                onClick={() => void refreshPlan(activeSpots)}
              >
                <RefreshIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── Dashboard body ───────────────────────────── */}
      <div className="flex flex-1 overflow-hidden" style={{ height: "calc(100vh - 3.5rem)" }}>

        {/* ── Sidebar (desktop) ─────────────────────── */}
        <aside
          className="hidden lg:flex flex-col gap-3 overflow-y-auto p-4 app-sidebar"
          style={{ scrollbarWidth: "thin", scrollbarColor: "var(--border) transparent" }}
        >
          {sidebar}
        </aside>

        {/* ── Main content ──────────────────────────── */}
        <main className="flex-1 overflow-y-auto min-w-0">

          {/* Mobile sidebar (collapsible, inline) */}
          {mobileSidebarOpen ? (
            <div className="lg:hidden border-b border-border p-4 space-y-3 bg-panel">
              {sidebar}
            </div>
          ) : null}

          {/* Map view */}
          {viewMode === "map" && activeSpots.length > 0 ? (
            <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
              <SpotMap spots={activeSpots} plan={plan} fullHeight />
            </div>
          ) : null}

          {/* Cards view */}
          {viewMode === "cards" ? (
            <div className="p-4 md:p-6 space-y-4 max-w-5xl">
              {activeSpots.length === 0 ? <EmptyPlanner /> : null}

              {planStatus === "loading" ? (
                <div className="panel p-4 flex items-center gap-3">
                  <div
                    className="h-4 w-4 shrink-0 rounded-full border-2 border-transparent"
                    style={{ borderTopColor: "var(--accent)", animation: "spin 0.8s linear infinite" }}
                  />
                  <p className="text-sm text-text-muted">Loading forecast windows…</p>
                </div>
              ) : null}

              {planError ? (
                <div className="panel p-4">
                  <p className="text-sm font-medium text-danger">{planError}</p>
                </div>
              ) : null}

              {activeSpots.length > 0 ? (
                <GlobalPlanner windows={globalWindows} locale={locale} issueCount={issueCount} />
              ) : null}

              <div className="space-y-4">
                {plan?.spots.map((spotPlan) => (
                  <SpotPlanCard key={spotPlan.spot.id} plan={spotPlan} locale={locale} />
                ))}
              </div>
            </div>
          ) : null}
        </main>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .app-shell { display: flex; flex-direction: column; }
      `}</style>
    </div>
  );
}
