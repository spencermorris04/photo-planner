import { test, expect } from "@playwright/test";

const geocodeResults = [
  {
    id: "new-york-40.713--74.006",
    name: "New York",
    admin1: "New York",
    country: "United States",
    latitude: 40.7128,
    longitude: -74.006,
    timezone: "America/New_York",
  },
];

const planResponse = {
  generatedAt: "2026-03-07T15:00:00.000Z",
  horizonDays: 1,
  spots: [
    {
      spot: {
        id: "new-york-40.713--74.006",
        name: "New York",
        latitude: 40.7128,
        longitude: -74.006,
        source: "search",
      },
      timezone: "America/New_York",
      currentSummary: {
        summary: "Excellent sunrise conditions next",
        nextWindow: null,
        visibleWindowCount: 2,
      },
      bestWindows: [
        {
          id: "new-york-40.713--74.006-2026-03-08-sunrise",
          spotId: "new-york-40.713--74.006",
          date: "2026-03-08",
          phase: "sunrise",
          start: "2026-03-08T11:18:00.000Z",
          end: "2026-03-08T12:15:00.000Z",
          anchorTime: "2026-03-08T11:18:00.000Z",
          score: 88,
          rating: "Excellent",
          summary: "Excellent sunrise window",
          reasons: ["Textured clouds for color", "Clear eastern horizon"],
          hidden: false,
          breakdown: {
            skyTexture: 26,
            horizonClarity: 22,
            dryness: 24,
            visibility: 9,
            wind: 7,
            availableWeight: 100,
          },
          metrics: {
            sampleCount: 2,
            cloudCover: 40,
            cloudCoverLow: 12,
            precipitationProbability: 8,
            precipitation: 0,
            visibility: 20000,
            windSpeed: 10,
            windGusts: 16,
          },
        },
      ],
      forecastDays: [
        {
          date: "2026-03-08",
          sunrise: "2026-03-08T11:18:00.000Z",
          sunset: "2026-03-08T22:53:00.000Z",
          weatherCode: 1,
          temperatureMax: 9,
          temperatureMin: 2,
          apparentTemperatureMax: 7,
          apparentTemperatureMin: -1,
          precipitationProbabilityMax: 12,
          precipitationHours: 0,
          windSpeedMax: 18,
        },
      ],
      dailyPlans: [
        {
          date: "2026-03-08",
          sunrise: "2026-03-08T11:18:00.000Z",
          sunset: "2026-03-08T22:53:00.000Z",
          weatherCode: 1,
          temperatureMax: 9,
          temperatureMin: 2,
          apparentTemperatureMax: 7,
          apparentTemperatureMin: -1,
          precipitationProbabilityMax: 12,
          precipitationHours: 0,
          windSpeedMax: 18,
          morningWindow: {
            id: "new-york-40.713--74.006-2026-03-08-sunrise",
            spotId: "new-york-40.713--74.006",
            date: "2026-03-08",
            phase: "sunrise",
            start: "2026-03-08T11:18:00.000Z",
            end: "2026-03-08T12:15:00.000Z",
            anchorTime: "2026-03-08T11:18:00.000Z",
            score: 88,
            rating: "Excellent",
            summary: "Excellent sunrise window",
            reasons: ["Textured clouds for color", "Clear eastern horizon"],
            hidden: false,
            breakdown: {
              skyTexture: 26,
              horizonClarity: 22,
              dryness: 24,
              visibility: 9,
              wind: 7,
              availableWeight: 100,
            },
            metrics: {
              sampleCount: 2,
              cloudCover: 40,
              cloudCoverLow: 12,
              precipitationProbability: 8,
              precipitation: 0,
              visibility: 20000,
              windSpeed: 10,
              windGusts: 16,
            },
          },
          eveningWindow: {
            id: "new-york-40.713--74.006-2026-03-08-sunset",
            spotId: "new-york-40.713--74.006",
            date: "2026-03-08",
            phase: "sunset",
            start: "2026-03-08T22:00:00.000Z",
            end: "2026-03-08T22:53:00.000Z",
            anchorTime: "2026-03-08T22:53:00.000Z",
            score: 75,
            rating: "Good",
            summary: "Good sunset window",
            reasons: ["Low rain risk", "Calm winds"],
            hidden: false,
            breakdown: {
              skyTexture: 21,
              horizonClarity: 18,
              dryness: 24,
              visibility: 6,
              wind: 6,
              availableWeight: 100,
            },
            metrics: {
              sampleCount: 2,
              cloudCover: 35,
              cloudCoverLow: 18,
              precipitationProbability: 12,
              precipitation: 0,
              visibility: 16000,
              windSpeed: 12,
              windGusts: 18,
            },
          },
          bestWindowId: "new-york-40.713--74.006-2026-03-08-sunrise",
        },
      ],
      issues: [],
    },
  ],
};

test.beforeEach(async ({ page }) => {
  await page.route("**/api/geocode**", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify(geocodeResults),
    });
  });

  await page.route("**/api/photo-plan", async (route) => {
    const request = route.request();
    const postData = request.postDataJSON() as { spots?: unknown[] };
    const spots = postData.spots ?? [];

    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        ...planResponse,
        spots: spots.map((spot) => ({
          ...planResponse.spots[0],
          spot,
        })),
      }),
    });
  });
});

test("adds a saved spot from search and shows ranked windows", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("search-input").fill("New York");
  await expect(page.getByTestId("search-results")).toContainText("New York");
  await page.getByTestId("search-results").getByRole("button", { name: "Save" }).click();

  await expect(page.getByTestId("global-windows")).toContainText("Excellent sunrise window");
  await expect(page.getByRole("heading", { name: "Saved spots" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "New York" })).toBeVisible();
  await expect(page.getByText("Partly cloudy")).toBeVisible();
  await expect(page.getByText(/48°F \/ 36°F/)).toBeVisible();
});

test("adds coordinates manually", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("coords-name-input").fill("Cliffside");
  await page.getByTestId("coords-input").fill("40.7300, -73.9950");
  await page.getByTestId("save-coordinates-button").click();

  await expect(page.getByText("Cliffside")).toBeVisible();
  await expect(page.getByTestId("global-windows")).toBeVisible();
});

test("uses current location as a session-only spot", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 40.73, longitude: -73.995 });

  await page.goto("/");
  await page.getByTestId("use-current-location-button").click();

  await expect(page.getByText("Session only")).toBeVisible();
  await expect(page.getByText("Current location", { exact: true }).last()).toBeVisible();
});

test("shows a fallback message when geolocation fails", async ({ page }) => {
  await page.addInitScript(() => {
    window.navigator.geolocation.getCurrentPosition = (_success, error) => {
      error?.({
        code: 1,
        message: "denied",
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      } as GeolocationPositionError);
    };
  });

  await page.goto("/");
  await page.getByTestId("use-current-location-button").click();

  await expect(page.getByText(/Use exact coordinates instead/)).toBeVisible();
});
