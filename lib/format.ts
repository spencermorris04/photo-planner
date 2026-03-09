import type { PhotoRating, PhotoWindow } from "@/lib/types";

export function detectUnits(locale: string) {
  return locale === "en-US" ? "imperial" : "metric";
}

export function formatTime(
  iso: string,
  timezone: string,
  locale: string,
  includeZone = false,
) {
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: timezone,
    timeZoneName: includeZone ? "short" : undefined,
  }).format(new Date(iso));
}

export function formatDate(iso: string, timezone: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: timezone,
  }).format(new Date(iso));
}

export function formatWindowRange(
  window: PhotoWindow,
  timezone: string,
  locale: string,
) {
  return `${formatTime(window.start, timezone, locale)} - ${formatTime(window.end, timezone, locale)}`;
}

export function formatCoordinates(latitude: number, longitude: number) {
  return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
}

export function formatVisibility(meters: number | null, locale: string) {
  if (meters === null) {
    return "n/a";
  }

  if (detectUnits(locale) === "imperial") {
    return `${(meters / 1609.344).toFixed(1)} mi`;
  }

  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatWind(speedKmh: number | null, locale: string) {
  if (speedKmh === null) {
    return "n/a";
  }

  if (detectUnits(locale) === "imperial") {
    return `${(speedKmh / 1.609344).toFixed(0)} mph`;
  }

  return `${speedKmh.toFixed(0)} km/h`;
}

export function formatTemperature(celsius: number | null, locale: string) {
  if (celsius === null) {
    return "n/a";
  }

  if (detectUnits(locale) === "imperial") {
    return `${Math.round((celsius * 9) / 5 + 32)}°F`;
  }

  return `${Math.round(celsius)}°C`;
}

export function weatherCodeLabel(code: number | null) {
  switch (code) {
    case 0:
      return "Clear";
    case 1:
    case 2:
      return "Partly cloudy";
    case 3:
      return "Overcast";
    case 45:
    case 48:
      return "Fog";
    case 51:
    case 53:
    case 55:
      return "Drizzle";
    case 56:
    case 57:
      return "Freezing drizzle";
    case 61:
    case 63:
    case 65:
      return "Rain";
    case 66:
    case 67:
      return "Freezing rain";
    case 71:
    case 73:
    case 75:
      return "Snow";
    case 77:
      return "Snow grains";
    case 80:
    case 81:
    case 82:
      return "Rain showers";
    case 85:
    case 86:
      return "Snow showers";
    case 95:
      return "Thunderstorm";
    case 96:
    case 99:
      return "Thunderstorm with hail";
    default:
      return "Weather unavailable";
  }
}

export function ratingClassName(rating: PhotoRating) {
  switch (rating) {
    case "Excellent":
      return "status-excellent";
    case "Good":
      return "status-good";
    case "Fair":
      return "status-fair";
    default:
      return "status-poor";
  }
}

export function phaseLabel(phase: PhotoWindow["phase"]) {
  return phase === "sunrise" ? "Sunrise" : "Sunset";
}
