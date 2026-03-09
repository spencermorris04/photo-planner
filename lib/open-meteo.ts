import { fromZonedTime } from "date-fns-tz";
import { z } from "zod";

import type {
  ForecastBundle,
  HourlyForecastPoint,
  SearchPlace,
  Spot,
} from "@/lib/types";

const DEFAULT_FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const DEFAULT_GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search";

const geocodeSchema = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        admin1: z.string().optional(),
        country: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        timezone: z.string().optional(),
      }),
    )
    .optional(),
});

const forecastSchema = z.object({
  timezone: z.string(),
  hourly: z.object({
    time: z.array(z.string()),
    weather_code: z.array(z.number().nullable()),
    cloud_cover: z.array(z.number().nullable()),
    cloud_cover_low: z.array(z.number().nullable()),
    precipitation_probability: z.array(z.number().nullable()),
    precipitation: z.array(z.number().nullable()),
    visibility: z.array(z.number().nullable()),
    wind_speed_10m: z.array(z.number().nullable()),
    wind_gusts_10m: z.array(z.number().nullable()),
  }),
  daily: z.object({
    time: z.array(z.string()),
    sunrise: z.array(z.string()),
    sunset: z.array(z.string()),
    weather_code: z.array(z.number().nullable()),
    temperature_2m_max: z.array(z.number().nullable()),
    temperature_2m_min: z.array(z.number().nullable()),
    apparent_temperature_max: z.array(z.number().nullable()),
    apparent_temperature_min: z.array(z.number().nullable()),
    precipitation_probability_max: z.array(z.number().nullable()),
    precipitation_hours: z.array(z.number().nullable()),
    wind_speed_10m_max: z.array(z.number().nullable()),
  }),
});

function withApiKey(params: URLSearchParams) {
  const apiKey = process.env.OPEN_METEO_API_KEY;
  if (apiKey) {
    params.set("apikey", apiKey);
  }
}

function getForecastUrl() {
  return process.env.OPEN_METEO_FORECAST_BASE_URL ?? DEFAULT_FORECAST_URL;
}

function getGeocodeUrl() {
  return process.env.OPEN_METEO_GEOCODE_BASE_URL ?? DEFAULT_GEOCODE_URL;
}

export function normalizeGeocodeResponse(input: unknown): SearchPlace[] {
  const parsed = geocodeSchema.parse(input);
  return (parsed.results ?? []).map((place) => ({
    id: `${place.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${place.latitude.toFixed(3)}-${place.longitude.toFixed(3)}`,
    name: place.name,
    admin1: place.admin1 ?? null,
    country: place.country,
    latitude: place.latitude,
    longitude: place.longitude,
    timezone: place.timezone ?? null,
  }));
}

export function normalizeForecastResponse(
  input: unknown,
  timezoneOverride?: string,
): ForecastBundle {
  const parsed = forecastSchema.parse(input);
  const timezone = timezoneOverride ?? parsed.timezone;
  const hourlyLength = parsed.hourly.time.length;

  const hourlySeriesLengths = [
    parsed.hourly.weather_code.length,
    parsed.hourly.cloud_cover.length,
    parsed.hourly.cloud_cover_low.length,
    parsed.hourly.precipitation_probability.length,
    parsed.hourly.precipitation.length,
    parsed.hourly.visibility.length,
    parsed.hourly.wind_speed_10m.length,
    parsed.hourly.wind_gusts_10m.length,
  ];
  const dailySeriesLengths = [
    parsed.daily.time.length,
    parsed.daily.sunrise.length,
    parsed.daily.sunset.length,
    parsed.daily.weather_code.length,
    parsed.daily.temperature_2m_max.length,
    parsed.daily.temperature_2m_min.length,
    parsed.daily.apparent_temperature_max.length,
    parsed.daily.apparent_temperature_min.length,
    parsed.daily.precipitation_probability_max.length,
    parsed.daily.precipitation_hours.length,
    parsed.daily.wind_speed_10m_max.length,
  ];

  if (hourlySeriesLengths.some((length) => length !== hourlyLength)) {
    throw new Error("Forecast response contained mismatched hourly series lengths.");
  }

  if (dailySeriesLengths.some((length) => length !== parsed.daily.time.length)) {
    throw new Error("Forecast response contained mismatched daily series lengths.");
  }

  const hourly: HourlyForecastPoint[] = parsed.hourly.time.map((time, index) => ({
    time,
    instant: fromZonedTime(time, timezone).toISOString(),
    weatherCode: parsed.hourly.weather_code[index] ?? null,
    cloudCover: parsed.hourly.cloud_cover[index] ?? null,
    cloudCoverLow: parsed.hourly.cloud_cover_low[index] ?? null,
    precipitationProbability:
      parsed.hourly.precipitation_probability[index] ?? null,
    precipitation: parsed.hourly.precipitation[index] ?? null,
    visibility: parsed.hourly.visibility[index] ?? null,
    windSpeed: parsed.hourly.wind_speed_10m[index] ?? null,
    windGusts: parsed.hourly.wind_gusts_10m[index] ?? null,
  }));

  const daily = parsed.daily.time.map((date, index) => ({
    date,
    sunrise: parsed.daily.sunrise[index],
    sunset: parsed.daily.sunset[index],
    weatherCode: parsed.daily.weather_code[index] ?? null,
    temperatureMax: parsed.daily.temperature_2m_max[index] ?? null,
    temperatureMin: parsed.daily.temperature_2m_min[index] ?? null,
    apparentTemperatureMax:
      parsed.daily.apparent_temperature_max[index] ?? null,
    apparentTemperatureMin:
      parsed.daily.apparent_temperature_min[index] ?? null,
    precipitationProbabilityMax:
      parsed.daily.precipitation_probability_max[index] ?? null,
    precipitationHours: parsed.daily.precipitation_hours[index] ?? null,
    windSpeedMax: parsed.daily.wind_speed_10m_max[index] ?? null,
  }));

  return {
    timezone,
    horizonDays: daily.length,
    hourly,
    daily,
  };
}

export async function searchPlaces(query: string): Promise<SearchPlace[]> {
  const url = new URL(getGeocodeUrl());
  url.searchParams.set("name", query);
  url.searchParams.set("count", "6");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");
  withApiKey(url.searchParams);

  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Failed to search locations.");
  }

  return normalizeGeocodeResponse(await response.json());
}

export async function fetchForecast(
  spot: Spot,
  days = 16,
): Promise<ForecastBundle> {
  const url = new URL(getForecastUrl());
  url.searchParams.set("latitude", String(spot.latitude));
  url.searchParams.set("longitude", String(spot.longitude));
  url.searchParams.set("forecast_days", String(days));
  url.searchParams.set(
    "hourly",
    [
      "weather_code",
      "cloud_cover",
      "cloud_cover_low",
      "precipitation_probability",
      "precipitation",
      "visibility",
      "wind_speed_10m",
      "wind_gusts_10m",
    ].join(","),
  );
  url.searchParams.set(
    "daily",
    [
      "sunrise",
      "sunset",
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "apparent_temperature_max",
      "apparent_temperature_min",
      "precipitation_probability_max",
      "precipitation_hours",
      "wind_speed_10m_max",
    ].join(","),
  );
  url.searchParams.set("timezone", "auto");
  withApiKey(url.searchParams);

  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to fetch forecast for ${spot.name}.`);
  }

  return normalizeForecastResponse(await response.json());
}
