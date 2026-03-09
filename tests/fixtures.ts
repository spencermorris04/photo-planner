import { fromZonedTime } from "date-fns-tz";

import type { ForecastBundle, Spot } from "@/lib/types";

export const testSpot: Spot = {
  id: "hudson-overlook-40.7300--73.9950",
  name: "Hudson Overlook",
  latitude: 40.73,
  longitude: -73.995,
  source: "coords",
};

export const sampleForecastApiResponse = {
  timezone: "America/New_York",
  hourly: {
    time: [
      "2026-01-15T07:00",
      "2026-01-15T08:00",
      "2026-01-15T16:00",
      "2026-01-15T17:00",
    ],
    weather_code: [1, 1, 2, 2],
    cloud_cover: [35, 45, 38, 42],
    cloud_cover_low: [10, 15, 12, 15],
    precipitation_probability: [5, 5, 10, 12],
    precipitation: [0, 0, 0, 0],
    visibility: [20000, 20000, 18000, 18000],
    wind_speed_10m: [8, 9, 10, 11],
    wind_gusts_10m: [15, 18, 20, 21],
  },
  daily: {
    time: ["2026-01-15"],
    sunrise: ["2026-01-15T07:18"],
    sunset: ["2026-01-15T17:01"],
    weather_code: [1],
    temperature_2m_max: [6],
    temperature_2m_min: [1],
    apparent_temperature_max: [4],
    apparent_temperature_min: [-2],
    precipitation_probability_max: [12],
    precipitation_hours: [0],
    wind_speed_10m_max: [16],
  },
};

export const sampleForecastBundle: ForecastBundle = {
  timezone: "America/New_York",
  horizonDays: 1,
  hourly: sampleForecastApiResponse.hourly.time.map((time, index) => ({
    time,
    instant: fromZonedTime(time, "America/New_York").toISOString(),
    weatherCode: sampleForecastApiResponse.hourly.weather_code[index],
    cloudCover: sampleForecastApiResponse.hourly.cloud_cover[index],
    cloudCoverLow: sampleForecastApiResponse.hourly.cloud_cover_low[index],
    precipitationProbability:
      sampleForecastApiResponse.hourly.precipitation_probability[index],
    precipitation: sampleForecastApiResponse.hourly.precipitation[index],
    visibility: sampleForecastApiResponse.hourly.visibility[index],
    windSpeed: sampleForecastApiResponse.hourly.wind_speed_10m[index],
    windGusts: sampleForecastApiResponse.hourly.wind_gusts_10m[index],
  })),
  daily: [
    {
      date: "2026-01-15",
      sunrise: "2026-01-15T07:18",
      sunset: "2026-01-15T17:01",
      weatherCode: 1,
      temperatureMax: 6,
      temperatureMin: 1,
      apparentTemperatureMax: 4,
      apparentTemperatureMin: -2,
      precipitationProbabilityMax: 12,
      precipitationHours: 0,
      windSpeedMax: 16,
    },
  ],
};
