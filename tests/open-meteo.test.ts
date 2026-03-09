import {
  normalizeForecastResponse,
  normalizeGeocodeResponse,
} from "@/lib/open-meteo";
import { sampleForecastApiResponse } from "@/tests/fixtures";

describe("open-meteo normalization", () => {
  it("normalizes geocode responses", () => {
    expect(
      normalizeGeocodeResponse({
        results: [
          {
            name: "New York",
            admin1: "New York",
            country: "United States",
            latitude: 40.7128,
            longitude: -74.006,
            timezone: "America/New_York",
          },
        ],
      }),
    ).toEqual([
      {
        id: "new-york-40.713--74.006",
        name: "New York",
        admin1: "New York",
        country: "United States",
        latitude: 40.7128,
        longitude: -74.006,
        timezone: "America/New_York",
      },
    ]);
  });

  it("normalizes forecast responses into instants", () => {
    const result = normalizeForecastResponse(sampleForecastApiResponse);
    expect(result.timezone).toBe("America/New_York");
    expect(result.daily).toHaveLength(1);
    expect(result.hourly[0].instant).toBe("2026-01-15T12:00:00.000Z");
    expect(result.daily[0].temperatureMax).toBe(6);
    expect(result.daily[0].weatherCode).toBe(1);
  });
});
