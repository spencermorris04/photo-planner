import { vi } from "vitest";

vi.mock("@/lib/open-meteo", () => ({
  fetchForecast: vi.fn(),
}));

import { POST } from "@/app/api/photo-plan/route";
import { fetchForecast } from "@/lib/open-meteo";
import { sampleForecastBundle, testSpot } from "@/tests/fixtures";

describe("POST /api/photo-plan", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("returns a spot plan for successful forecasts", async () => {
    vi.mocked(fetchForecast).mockResolvedValue(sampleForecastBundle);

    const response = await POST(
      new Request("http://localhost/api/photo-plan", {
        method: "POST",
        body: JSON.stringify({ spots: [testSpot], days: 16 }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.spots).toHaveLength(1);
    expect(body.spots[0].spot.name).toBe("Hudson Overlook");
  });

  it("keeps partial failures isolated to the failing spot", async () => {
    vi.mocked(fetchForecast)
      .mockResolvedValueOnce(sampleForecastBundle)
      .mockRejectedValueOnce(new Error("Upstream failed"));

    const response = await POST(
      new Request("http://localhost/api/photo-plan", {
        method: "POST",
        body: JSON.stringify({
          spots: [
            testSpot,
            { ...testSpot, id: "bad", name: "Bad Spot" },
          ],
        }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.spots[0].error).toBeUndefined();
    expect(body.spots[1].error).toBe("Upstream failed");
  });
});
