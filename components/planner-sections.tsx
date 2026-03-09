import clsx from "clsx";

import {
  formatCoordinates,
  formatDate,
  formatTemperature,
  formatTime,
  formatVisibility,
  formatWind,
  formatWindowRange,
  phaseLabel,
  ratingClassName,
  weatherCodeLabel,
} from "@/lib/format";
import type { DailyForecast, PhotoRating, PhotoWindow, Spot, SpotPlan } from "@/lib/types";

// ── Icons ──────────────────────────────────────────────────────────────────

function SunriseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2v2M4.93 4.93l1.41 1.41M2 12h2M20 12h2M18.66 4.93l-1.41 1.41" />
      <path d="M17 12a5 5 0 1 1-10 0" />
      <path d="M3 17h18" />
      <path d="M5 21h14" />
    </svg>
  );
}

function SunsetIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 12a5 5 0 1 1-10 0" />
      <path d="M12 2v2M4.93 4.93l1.41 1.41M2 12h2M20 12h2M18.66 4.93l-1.41 1.41" />
      <path d="M3 17h18" />
      <path d="M5 21h14" />
    </svg>
  );
}

function MapPinIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 1 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function StarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────────

function ratedCardClass(rating: PhotoRating): string {
  if (rating === "Excellent") return "rated-card rated-card-excellent";
  if (rating === "Good") return "rated-card rated-card-good";
  if (rating === "Fair") return "rated-card rated-card-fair";
  if (rating === "Poor") return "rated-card rated-card-poor";
  return "rated-card rated-card-unknown";
}

function scorePillClass(rating: PhotoRating): string {
  if (rating === "Excellent") return "score-pill score-pill-excellent";
  if (rating === "Good") return "score-pill score-pill-good";
  if (rating === "Fair") return "score-pill score-pill-fair";
  if (rating === "Poor") return "score-pill score-pill-poor";
  return "score-pill";
}

function windowBadgeClass(rating: PhotoRating): string {
  return clsx("window-badge", ratingClassName(rating));
}

function PhaseIcon({ phase, className }: { phase: string; className?: string }) {
  const p = phase?.toLowerCase() ?? "";
  if (p.includes("morning") || p.includes("sunrise")) {
    return <SunriseIcon className={className} />;
  }
  return <SunsetIcon className={className} />;
}

// ── Components ─────────────────────────────────────────────────────────────

function ScorePill({ window }: { window: PhotoWindow }) {
  return (
    <span className={scorePillClass(window.rating)}>
      {window.score}
      <span style={{ fontSize: "0.65rem", fontWeight: 500, opacity: 0.7 }}>{window.rating}</span>
    </span>
  );
}

function WindowBadge({ window }: { window: PhotoWindow }) {
  return (
    <span className={windowBadgeClass(window.rating)}>
      {window.rating} · {window.score}
    </span>
  );
}

// ── Empty state ────────────────────────────────────────────────────────────

export function EmptyPlanner() {
  return (
    <section className="panel p-6" data-testid="empty-state">
      <div className="flex items-start gap-4">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
          style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
        >
          <StarIcon className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-text">Start planning your shots</h2>
          <p className="mt-1 text-sm leading-relaxed text-text-muted">
            Add a location using the panel to get ranked sunrise and sunset windows.
          </p>
        </div>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {[
          { icon: "🔍", title: "Search a place", desc: "Cities, parks, and postal areas" },
          { icon: "📍", title: "Paste coordinates", desc: "Exact overlooks and trailheads" },
          { icon: "📡", title: "Current location", desc: "Quick one-session forecast" },
        ].map(({ icon, title, desc }) => (
          <div key={title} className="panel-muted px-4 py-4">
            <div className="text-xl mb-2">{icon}</div>
            <p className="text-sm font-semibold text-text">{title}</p>
            <p className="mt-0.5 text-xs text-text-muted">{desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── Spot list ──────────────────────────────────────────────────────────────

export function SpotList({
  savedSpots,
  sessionSpot,
  onRemove,
  onClearSession,
}: {
  savedSpots: Spot[];
  sessionSpot: Spot | null;
  onRemove: (spotId: string) => void;
  onClearSession: () => void;
}) {
  const total = savedSpots.length + (sessionSpot ? 1 : 0);

  return (
    <section className="panel overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <p className="section-label">Saved spots</p>
        <span
          className="inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-semibold"
          style={{ background: total > 0 ? "var(--accent-soft)" : "var(--panel-muted)", color: total > 0 ? "var(--accent-strong)" : "var(--text-muted)" }}
        >
          {total}
        </span>
      </div>

      <div className="px-3 py-3 space-y-2">
        {savedSpots.length === 0 && !sessionSpot ? (
          <p className="px-1 py-2 text-sm text-text-muted">No saved locations yet.</p>
        ) : null}

        {savedSpots.map((spot) => (
          <div
            key={spot.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-border bg-panel-strong px-3 py-2.5"
          >
            <div className="min-w-0 flex items-center gap-2.5">
              <MapPinIcon className="h-4 w-4 shrink-0 text-text-muted" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text truncate">{spot.name}</p>
                <p className="mono text-xs text-text-muted">
                  {formatCoordinates(spot.latitude, spot.longitude)}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="button-quiet shrink-0"
              style={{ padding: "0.35rem", borderRadius: "8px" }}
              title="Remove spot"
              onClick={() => onRemove(spot.id)}
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </div>
        ))}

        {sessionSpot ? (
          <div
            className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5"
            style={{ background: "var(--accent-soft)", border: "1px dashed var(--accent)" }}
          >
            <div className="min-w-0 flex items-center gap-2.5">
              <MapPinIcon className="h-4 w-4 shrink-0 text-accent" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-semibold text-text truncate">{sessionSpot.name}</p>
                  <span
                    className="inline-flex rounded-md px-1.5 py-0.5 text-xs font-semibold"
                    style={{ background: "rgba(194,122,14,0.15)", color: "var(--accent-strong)" }}
                  >
                    Session
                  </span>
                </div>
                <p className="mono text-xs text-text-muted">
                  {formatCoordinates(sessionSpot.latitude, sessionSpot.longitude)}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="button-quiet shrink-0"
              style={{ padding: "0.35rem", borderRadius: "8px" }}
              title="Clear session spot"
              onClick={onClearSession}
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

// ── Forecast day card (compact, used in horizontal strip) ──────────────────

function ForecastDayCard({
  day,
  timezone,
  locale,
}: {
  day: DailyForecast;
  timezone: string;
  locale: string;
}) {
  return (
    <div
      className="shrink-0 rounded-xl border border-border bg-panel-strong px-3 py-3"
      style={{ minWidth: "9rem", boxShadow: "var(--shadow-sm)" }}
    >
      <p className="text-xs font-bold text-text">
        {formatDate(day.sunrise, timezone, locale)}
      </p>
      <p className="mt-1.5 text-sm font-semibold text-text leading-tight">
        {weatherCodeLabel(day.weatherCode)}
      </p>
      <p className="mt-2 text-sm font-semibold text-text">
        {formatTemperature(day.temperatureMax, locale)}{" "}
        <span className="text-text-muted font-normal">/ {formatTemperature(day.temperatureMin, locale)}</span>
      </p>
      <div className="mt-2 space-y-0.5">
        <p className="text-xs text-text-muted">
          Rain {day.precipitationProbabilityMax ?? "n/a"}% · {day.precipitationHours ?? 0}h
        </p>
        <p className="text-xs text-text-muted">{formatWind(day.windSpeedMax, locale)}</p>
        <p className="text-xs text-text-muted">
          {formatTime(day.sunrise, timezone, locale)} — {formatTime(day.sunset, timezone, locale)}
        </p>
      </div>
    </div>
  );
}

// ── Global planner ─────────────────────────────────────────────────────────

export function GlobalPlanner({
  windows,
  locale,
  issueCount,
}: {
  windows: Array<PhotoWindow & { spotName: string; timezone: string }>;
  locale: string;
  issueCount: number;
}) {
  return (
    <section className="panel overflow-hidden" data-testid="global-windows">
      {/* Header bar */}
      <div
        className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-4"
        style={{ background: "linear-gradient(135deg, var(--panel) 0%, var(--accent-soft) 100%)" }}
      >
        <div>
          <p className="section-label">Best upcoming windows</p>
          <p className="mt-0.5 text-xs text-text-muted">
            Top-ranked across all your spots
          </p>
        </div>
        <span
          className="shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold"
          style={{ background: "var(--accent-soft)", color: "var(--accent-strong)", border: "1px solid rgba(194,122,14,0.25)" }}
        >
          <StarIcon className="h-3 w-3" />
          Top {windows.length}
        </span>
      </div>

      <div className="p-4 space-y-3">
        {windows.length === 0 ? (
          <p className="text-sm text-text-muted py-2">
            {issueCount > 0
              ? "No ranked windows are available — one or more forecasts returned incomplete data."
              : "No windows are scoring above the threshold yet."}
          </p>
        ) : null}

        {windows.map((window, i) => (
          <article
            key={window.id}
            className={ratedCardClass(window.rating)}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="inline-flex items-center justify-center rounded-lg text-xs font-bold"
                    style={{
                      minWidth: "1.5rem",
                      height: "1.5rem",
                      background: i === 0 ? "var(--accent)" : "var(--panel-muted)",
                      color: i === 0 ? "#fff9ee" : "var(--text-muted)",
                      padding: "0 0.35rem",
                    }}
                  >
                    {i + 1}
                  </span>
                  <p className="text-sm font-bold text-text">{window.spotName}</p>
                  <span className={windowBadgeClass(window.rating)}>
                    {window.rating}
                  </span>
                </div>
                <p className="mt-1 text-xs text-text-muted">
                  {phaseLabel(window.phase)} · {formatDate(window.anchorTime, window.timezone, locale)} · {formatWindowRange(window, window.timezone, locale)}
                </p>
                <p className="mt-1.5 text-sm text-text leading-snug">{window.summary}</p>
              </div>
              <ScorePill window={window} />
            </div>
            {window.reasons.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {window.reasons.map((reason) => (
                  <span key={reason} className="chip">{reason}</span>
                ))}
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}

// ── Window detail card (in spot plan) ─────────────────────────────────────

function WindowDetailCard({ window, timezone, locale }: { window: PhotoWindow; timezone: string; locale: string }) {
  return (
    <div className={ratedCardClass(window.rating)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <PhaseIcon phase={window.phase} className="h-4 w-4 text-text-muted shrink-0" />
          <p className="text-sm font-bold text-text">{phaseLabel(window.phase)}</p>
        </div>
        <ScorePill window={window} />
      </div>
      <p className="mt-1.5 text-xs text-text-muted">
        {formatDate(window.anchorTime, timezone, locale)}
      </p>
      <p className="mt-0.5 text-sm font-semibold text-text">
        {formatWindowRange(window, timezone, locale)}
      </p>
      <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs text-text-muted">
        <span>Clouds {Math.round(window.metrics.cloudCover)}%</span>
        <span>Low cloud {Math.round(window.metrics.cloudCoverLow)}%</span>
        <span>Rain {Math.round(window.metrics.precipitationProbability)}%</span>
        <span>Vis. {formatVisibility(window.metrics.visibility, locale)}</span>
        <span>Wind {formatWind(window.metrics.windSpeed, locale)}</span>
        <span>Gusts {formatWind(window.metrics.windGusts, locale)}</span>
      </div>
      {window.reasons.length > 0 ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {window.reasons.map((reason) => (
            <span key={reason} className="chip">{reason}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// ── Spot plan card ─────────────────────────────────────────────────────────

export function SpotPlanCard({
  plan,
  locale,
}: {
  plan: SpotPlan;
  locale: string;
}) {
  const previewWindows = plan.bestWindows.slice(0, 3);

  return (
    <section className="panel overflow-hidden" data-testid={`spot-plan-${plan.spot.id}`}>
      {/* Card header */}
      <div className="px-5 py-4 border-b border-border">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-base font-bold text-text">{plan.spot.name}</h2>
              <span className="chip">{plan.timezone}</span>
            </div>
            <p className="mono mt-1 text-xs text-text-muted">
              {formatCoordinates(plan.spot.latitude, plan.spot.longitude)}
            </p>
            <p className="mt-1.5 text-sm text-text-muted leading-snug">{plan.currentSummary.summary}</p>
            {plan.error ? (
              <p className="mt-1.5 text-sm font-medium text-danger">{plan.error}</p>
            ) : null}
            {plan.issues?.length ? (
              <ul className="mt-2 space-y-0.5">
                {plan.issues.slice(0, 3).map((issue) => (
                  <li key={issue} className="text-xs font-medium text-danger">{issue}</li>
                ))}
              </ul>
            ) : null}
          </div>

          {/* Top 3 window mini-cards */}
          {previewWindows.length > 0 ? (
            <div className="flex gap-2 flex-wrap">
              {previewWindows.map((window) => (
                <div
                  key={window.id}
                  className="rounded-xl border border-border bg-panel-muted px-3 py-2.5 text-center min-w-[6.5rem]"
                >
                  <p className="text-xs font-bold text-text">{phaseLabel(window.phase)}</p>
                  <p className="mt-1 text-xs text-text-muted">{formatDate(window.anchorTime, plan.timezone, locale)}</p>
                  <p
                    className="mt-1.5 text-base font-black"
                    style={{
                      color:
                        window.rating === "Excellent" ? "var(--accent-strong)" :
                        window.rating === "Good" ? "var(--success)" :
                        window.rating === "Fair" ? "var(--warning)" :
                        "var(--danger)",
                    }}
                  >{window.score}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Body */}
      <div className="p-4 space-y-5">
        {/* Best windows */}
        {previewWindows.length > 0 ? (
          <div>
            <p className="section-label mb-3">Next best windows</p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {previewWindows.map((window) => (
                <WindowDetailCard
                  key={window.id}
                  window={window}
                  timezone={plan.timezone}
                  locale={locale}
                />
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-text-muted">No sunrise or sunset windows above threshold.</p>
        )}

        {/* Forecast strip */}
        {plan.forecastDays.length > 0 ? (
          <div>
            <p className="section-label mb-3">16-day forecast</p>
            <div className="scroll-x">
              {plan.forecastDays.map((day) => (
                <ForecastDayCard
                  key={day.date}
                  day={day}
                  timezone={plan.timezone}
                  locale={locale}
                />
              ))}
            </div>
          </div>
        ) : null}

        {/* Daily breakdown */}
        {plan.dailyPlans.length > 0 ? (
          <div>
            <p className="section-label mb-3">Daily breakdown</p>
            <div className="space-y-2">
              {plan.dailyPlans.map((day) => (
                <details
                  key={day.date}
                  className="group rounded-xl border border-border bg-panel-strong overflow-hidden"
                >
                  <summary className="flex cursor-pointer items-center gap-3 px-4 py-3 select-none">
                    {/* Expand icon */}
                    <ChevronDownIcon
                      className="h-4 w-4 shrink-0 text-text-muted transition-transform group-open:rotate-180"
                    />

                    {/* Date */}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-text">
                        {formatDate(day.sunrise, plan.timezone, locale)}
                      </p>
                      <p className="text-xs text-text-muted">
                        {formatTime(day.sunrise, plan.timezone, locale)} — {formatTime(day.sunset, plan.timezone, locale)}
                      </p>
                    </div>

                    {/* Morning badge */}
                    <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                      <SunriseIcon className="h-3.5 w-3.5 text-text-muted" />
                      <WindowBadge window={day.morningWindow} />
                    </div>

                    {/* Evening badge */}
                    <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                      <SunsetIcon className="h-3.5 w-3.5 text-text-muted" />
                      <WindowBadge window={day.eveningWindow} />
                    </div>

                    {/* Mobile: just scores */}
                    <div className="flex sm:hidden items-center gap-2 shrink-0">
                      <ScorePill window={day.morningWindow} />
                      <ScorePill window={day.eveningWindow} />
                    </div>
                  </summary>

                  <div className="border-t border-border px-4 py-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      {[day.morningWindow, day.eveningWindow].map((window) => (
                        <WindowDetailCard
                          key={window.id}
                          window={window}
                          timezone={plan.timezone}
                          locale={locale}
                        />
                      ))}
                    </div>
                  </div>
                </details>
              ))}
            </div>
          </div>
        ) : (
          plan.dailyPlans.length === 0 && plan.forecastDays.length > 0 ? (
            <p className="text-sm text-text-muted">
              Photo-window scoring is unavailable for the current forecast data.
            </p>
          ) : null
        )}
      </div>
    </section>
  );
}
