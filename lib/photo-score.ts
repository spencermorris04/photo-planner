import SunCalc from "suncalc";
import { fromZonedTime } from "date-fns-tz";

import type {
  DailyForecast,
  DailyPlan,
  ForecastBundle,
  HourlyForecastPoint,
  PhotoRating,
  PhotoWindow,
  ScoreBreakdown,
  Spot,
  SpotPlan,
  WindowMetrics,
} from "@/lib/types";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function average(values: Array<number | null>) {
  const available = values.filter((value): value is number => value !== null);
  if (!available.length) {
    return null;
  }

  return available.reduce((sum, value) => sum + value, 0) / available.length;
}

function requireAverage(
  values: Array<number | null>,
  metric: string,
  context: string,
) {
  const value = average(values);
  if (value === null) {
    throw new Error(`${context}: missing ${metric} forecast data.`);
  }

  return value;
}

function textureScore(cloudCover: number) {
  const idealMidpoint = 47.5;
  const distance = Math.abs(cloudCover - idealMidpoint);
  return clamp(30 - (distance / 47.5) * 30, 0, 30);
}

function horizonScore(lowCloud: number) {
  return clamp(25 - (lowCloud / 70) * 25, 0, 25);
}

function drynessScore(precipitationProbability: number, precipitation: number) {
  let score = 25;

  if (precipitationProbability > 20) {
    score -= ((precipitationProbability - 20) / 80) * 18;
  }

  if (precipitation > 0.1) {
    score -= clamp(((precipitation - 0.1) / 2) * 20, 0, 20);
  }

  return clamp(score, 0, 25);
}

function visibilityScore(visibility: number) {
  const kilometers = visibility / 1000;
  if (kilometers >= 16) {
    return 10;
  }

  if (kilometers <= 5) {
    return 0;
  }

  return clamp(((kilometers - 5) / 11) * 10, 0, 10);
}

function windScore(windSpeed: number) {
  if (windSpeed <= 12) {
    return 10;
  }

  if (windSpeed >= 35) {
    return 0;
  }

  return clamp(10 - ((windSpeed - 12) / 23) * 10, 0, 10);
}

function ratingForScore(score: number): PhotoRating {
  if (score >= 80) {
    return "Excellent";
  }

  if (score >= 68) {
    return "Good";
  }

  if (score >= 55) {
    return "Fair";
  }

  return "Poor";
}

function getWindowSamples(hourly: HourlyForecastPoint[], start: Date, end: Date) {
  return hourly.filter((entry) => {
    const instant = new Date(entry.instant).getTime();
    return instant >= start.getTime() && instant <= end.getTime();
  });
}

function describeReasons(
  phase: PhotoWindow["phase"],
  breakdown: ScoreBreakdown,
  averages: {
    cloudCover: number;
    lowCloud: number;
  },
) {
  const reasons: string[] = [];

  if (breakdown.skyTexture >= 20 && averages.cloudCover >= 20) {
    reasons.push("Textured clouds for color");
  }

  if (breakdown.horizonClarity >= 18 && averages.lowCloud <= 30) {
    reasons.push(
      phase === "sunrise" ? "Clear eastern horizon" : "Clear western horizon",
    );
  }

  if (breakdown.dryness >= 18) {
    reasons.push("Low rain risk");
  }

  if (breakdown.wind >= 7) {
    reasons.push("Calm winds");
  }

  if (breakdown.visibility >= 7.5) {
    reasons.push("Long visibility for distant layers");
  }

  if (!reasons.length) {
    reasons.push("Mixed conditions");
  }

  return reasons.slice(0, 3);
}

function normalizeWindowBounds(start: Date, end: Date, anchor: Date) {
  if (start.getTime() < end.getTime()) {
    return { start, end, anchor };
  }

  const hourMs = 60 * 60 * 1000;
  return {
    start: new Date(anchor.getTime() - hourMs),
    end: new Date(anchor.getTime() + hourMs),
    anchor,
  };
}

function buildWindow(
  spot: Spot,
  forecast: ForecastBundle,
  date: string,
  sunriseLocal: string,
  sunsetLocal: string,
  phase: PhotoWindow["phase"],
) {
  const localNoon = fromZonedTime(`${date}T12:00:00`, forecast.timezone);
  const sunTimes = SunCalc.getTimes(localNoon, spot.latitude, spot.longitude);

  const sunrise = fromZonedTime(sunriseLocal, forecast.timezone);
  const sunset = fromZonedTime(sunsetLocal, forecast.timezone);
  const goldenHourStart = sunTimes.goldenHour as Date | undefined;
  const goldenHourEnd = sunTimes.goldenHourEnd as Date | undefined;

  if (!goldenHourStart || !goldenHourEnd) {
    throw new Error(`${spot.name} ${date}: missing astronomical golden-hour data.`);
  }

  const start = phase === "sunrise" ? sunrise : goldenHourStart;
  const end = phase === "sunrise" ? goldenHourEnd : sunset;
  const anchorTime = phase === "sunrise" ? sunrise : sunset;
  const bounds = normalizeWindowBounds(start, end, anchorTime);
  const samples = getWindowSamples(forecast.hourly, bounds.start, bounds.end);

  if (!samples.length) {
    throw new Error(
      `${spot.name} ${date} ${phase}: no hourly forecast samples overlap this photo window.`,
    );
  }

  const context = `${spot.name} ${date} ${phase}`;
  const metrics: WindowMetrics = {
    sampleCount: samples.length,
    cloudCover: Number(
      requireAverage(
        samples.map((sample) => sample.cloudCover),
        "cloud cover",
        context,
      ).toFixed(1),
    ),
    cloudCoverLow: Number(
      requireAverage(
        samples.map((sample) => sample.cloudCoverLow),
        "low cloud cover",
        context,
      ).toFixed(1),
    ),
    precipitationProbability: Number(
      requireAverage(
        samples.map((sample) => sample.precipitationProbability),
        "precipitation probability",
        context,
      ).toFixed(1),
    ),
    precipitation: Number(
      requireAverage(
        samples.map((sample) => sample.precipitation),
        "precipitation",
        context,
      ).toFixed(2),
    ),
    visibility: Number(
      requireAverage(
        samples.map((sample) => sample.visibility),
        "visibility",
        context,
      ).toFixed(0),
    ),
    windSpeed: Number(
      requireAverage(
        samples.map((sample) => sample.windSpeed),
        "wind speed",
        context,
      ).toFixed(1),
    ),
    windGusts: Number(
      requireAverage(
        samples.map((sample) => sample.windGusts),
        "wind gusts",
        context,
      ).toFixed(1),
    ),
  };

  const breakdown: ScoreBreakdown = {
    skyTexture: Number(textureScore(metrics.cloudCover).toFixed(1)),
    horizonClarity: Number(horizonScore(metrics.cloudCoverLow).toFixed(1)),
    dryness: Number(
      drynessScore(
        metrics.precipitationProbability,
        metrics.precipitation,
      ).toFixed(1),
    ),
    visibility: Number(visibilityScore(metrics.visibility).toFixed(1)),
    wind: Number(windScore(metrics.windSpeed).toFixed(1)),
    availableWeight: 100,
  };

  const earnedWeight =
    breakdown.skyTexture +
    breakdown.horizonClarity +
    breakdown.dryness +
    breakdown.visibility +
    breakdown.wind;
  const score = Math.round((earnedWeight / breakdown.availableWeight) * 100);
  const rating = ratingForScore(score);

  return {
    id: `${spot.id}-${date}-${phase}`,
    spotId: spot.id,
    date,
    phase,
    start: bounds.start.toISOString(),
    end: bounds.end.toISOString(),
    anchorTime: anchorTime.toISOString(),
    score,
    rating,
    summary: `${rating} ${phase === "sunrise" ? "sunrise" : "sunset"} window`,
    reasons: describeReasons(phase, breakdown, {
      cloudCover: metrics.cloudCover,
      lowCloud: metrics.cloudCoverLow,
    }),
    hidden: score < 55,
    breakdown,
    metrics,
  } satisfies PhotoWindow;
}

export function buildSpotPlan(spot: Spot, forecast: ForecastBundle): SpotPlan {
  const issues: string[] = [];
  const dailyPlans: DailyPlan[] = [];
  const forecastDays: DailyForecast[] = forecast.daily.map((day) => ({
    date: day.date,
    sunrise: fromZonedTime(day.sunrise, forecast.timezone).toISOString(),
    sunset: fromZonedTime(day.sunset, forecast.timezone).toISOString(),
    weatherCode: day.weatherCode,
    temperatureMax: day.temperatureMax,
    temperatureMin: day.temperatureMin,
    apparentTemperatureMax: day.apparentTemperatureMax,
    apparentTemperatureMin: day.apparentTemperatureMin,
    precipitationProbabilityMax: day.precipitationProbabilityMax,
    precipitationHours: day.precipitationHours,
    windSpeedMax: day.windSpeedMax,
  }));

  for (const day of forecast.daily) {
    try {
      const morningWindow = buildWindow(
        spot,
        forecast,
        day.date,
        day.sunrise,
        day.sunset,
        "sunrise",
      );
      const eveningWindow = buildWindow(
        spot,
        forecast,
        day.date,
        day.sunrise,
        day.sunset,
        "sunset",
      );

      dailyPlans.push({
        date: day.date,
        sunrise: fromZonedTime(day.sunrise, forecast.timezone).toISOString(),
        sunset: fromZonedTime(day.sunset, forecast.timezone).toISOString(),
        weatherCode: day.weatherCode,
        temperatureMax: day.temperatureMax,
        temperatureMin: day.temperatureMin,
        apparentTemperatureMax: day.apparentTemperatureMax,
        apparentTemperatureMin: day.apparentTemperatureMin,
        precipitationProbabilityMax: day.precipitationProbabilityMax,
        precipitationHours: day.precipitationHours,
        windSpeedMax: day.windSpeedMax,
        morningWindow,
        eveningWindow,
        bestWindowId:
          morningWindow.score >= eveningWindow.score
            ? morningWindow.id
            : eveningWindow.id,
      });
    } catch (error) {
      issues.push(
        error instanceof Error
          ? error.message
          : `${spot.name} ${day.date}: unable to build photo windows.`,
      );
    }
  }

  const allWindows = dailyPlans.flatMap((day) => [day.morningWindow, day.eveningWindow]);
  const bestWindows = allWindows
    .filter((window) => !window.hidden)
    .sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }

      return (
        new Date(left.anchorTime).getTime() - new Date(right.anchorTime).getTime()
      );
    });

  const nextWindow =
    [...bestWindows].sort(
      (left, right) =>
        new Date(left.anchorTime).getTime() - new Date(right.anchorTime).getTime(),
    )[0] ?? null;

  const error =
    issues.length > 0
      ? issues.length === forecast.daily.length
        ? "Forecast data was incomplete for every photo window at this spot."
        : `Skipped ${issues.length} day${issues.length === 1 ? "" : "s"} because forecast window data was incomplete.`
      : undefined;

  return {
    spot,
    timezone: forecast.timezone,
    currentSummary: {
      nextWindow,
      visibleWindowCount: bestWindows.length,
      summary: nextWindow
        ? `${nextWindow.rating} ${nextWindow.phase} conditions next`
        : error
          ? "Forecast data is incomplete for this spot"
          : "No strong windows in the available forecast",
    },
    bestWindows,
    forecastDays,
    dailyPlans,
    error,
    issues,
  };
}
