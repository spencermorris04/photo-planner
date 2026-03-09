"use client";

import { useState } from "react";

type Tab = "coords" | "current";

function PinIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 1 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function LocationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 1v4M12 19v4M1 12h4M19 12h4" />
    </svg>
  );
}

export function AddSpotPanel({
  coordinateInput,
  setCoordinateInput,
  coordinateName,
  setCoordinateName,
  coordinateError,
  onSaveCoordinates,
  currentName,
  setCurrentName,
  geolocationState,
  onUseCurrentLocation,
}: {
  coordinateInput: string;
  setCoordinateInput: (value: string) => void;
  coordinateName: string;
  setCoordinateName: (value: string) => void;
  coordinateError: string | null;
  onSaveCoordinates: () => void;
  currentName: string;
  setCurrentName: (value: string) => void;
  geolocationState: string | null;
  onUseCurrentLocation: () => void;
}) {
  const [tab, setTab] = useState<Tab>("coords");

  const tabs: { id: Tab; label: string; Icon: (p: { className?: string }) => React.JSX.Element }[] = [
    { id: "coords", label: "Coordinates", Icon: PinIcon },
    { id: "current", label: "My location", Icon: LocationIcon },
  ];

  return (
    <section className="panel overflow-hidden">
      {/* Header + tab switcher */}
      <div className="px-4 pt-4 pb-3 border-b border-border">
        <p className="section-label mb-2">Add location</p>
        <div
          className="flex gap-1 rounded-xl p-1"
          style={{ background: "var(--panel-muted)" }}
        >
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5"
              style={{
                fontSize: "0.8rem",
                fontWeight: 600,
                background: tab === id ? "var(--panel-strong)" : "transparent",
                color: tab === id ? "var(--text)" : "var(--text-muted)",
                boxShadow: tab === id ? "var(--shadow-sm)" : "none",
                border: tab === id ? "1px solid var(--border)" : "1px solid transparent",
                transition: "all 120ms ease",
              }}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className="px-4 py-4">
        {tab === "coords" ? (
          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text-muted">Spot name</label>
              <input
                className="field"
                data-testid="coords-name-input"
                placeholder="e.g. Yosemite Valley overlook"
                value={coordinateName}
                onChange={(e) => setCoordinateName(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text-muted">Coordinates</label>
              <input
                className="field mono"
                data-testid="coords-input"
                placeholder="40.7128, -74.0060"
                value={coordinateInput}
                onChange={(e) => setCoordinateInput(e.target.value)}
              />
            </div>
            {coordinateError ? (
              <p className="text-xs font-medium text-danger">{coordinateError}</p>
            ) : (
              <p className="text-xs text-text-muted">Decimal degrees — latitude, longitude</p>
            )}
            <button
              type="button"
              className="button-primary w-full"
              data-testid="save-coordinates-button"
              onClick={onSaveCoordinates}
            >
              Save spot
            </button>
          </div>
        ) : null}

        {tab === "current" ? (
          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text-muted">
                Name <span className="font-normal">(optional — saves permanently)</span>
              </label>
              <input
                className="field"
                data-testid="current-name-input"
                placeholder="Leave blank for session only"
                value={currentName}
                onChange={(e) => setCurrentName(e.target.value)}
              />
            </div>
            {geolocationState ? (
              <p
                className="text-xs font-medium"
                style={{
                  color:
                    geolocationState.includes("denied") || geolocationState.includes("not available")
                      ? "var(--danger)"
                      : geolocationState.includes("Checking")
                        ? "var(--text-muted)"
                        : "var(--success)",
                }}
              >
                {geolocationState}
              </p>
            ) : (
              <p className="text-xs text-text-muted">
                Add a name to save permanently, or leave blank for a one-session forecast.
              </p>
            )}
            <button
              type="button"
              className="button-primary w-full"
              data-testid="use-current-location-button"
              onClick={onUseCurrentLocation}
            >
              <LocationIcon className="h-4 w-4" />
              Use my location
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
