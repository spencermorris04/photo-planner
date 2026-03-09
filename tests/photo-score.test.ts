import { buildSpotPlan } from "@/lib/photo-score";
import { sampleForecastBundle, testSpot } from "@/tests/fixtures";

describe("photo scoring", () => {
  it("builds visible sunrise and sunset windows for good conditions", () => {
    const plan = buildSpotPlan(testSpot, sampleForecastBundle);

    expect(plan.bestWindows.length).toBeGreaterThan(0);
    expect(plan.bestWindows[0].score).toBeGreaterThanOrEqual(55);
    expect(plan.dailyPlans[0].morningWindow.reasons).toContain(
      "Textured clouds for color",
    );
    expect(plan.dailyPlans[0].morningWindow.metrics.cloudCover).toBeGreaterThan(0);
  });

  it("surfaces an issue when required forecast data is missing", () => {
    const forecast = {
      ...sampleForecastBundle,
      hourly: sampleForecastBundle.hourly.map((entry) => ({
        ...entry,
        visibility: null,
      })),
    };

    const plan = buildSpotPlan(testSpot, forecast);
    expect(plan.dailyPlans).toEqual([]);
    expect(plan.issues?.[0]).toContain("missing visibility forecast data");
  });
});
