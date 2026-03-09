import { vi } from "vitest";

vi.mock("@/lib/open-meteo", () => ({
  searchPlaces: vi.fn(),
}));

import { GET } from "@/app/api/geocode/route";
import { searchPlaces } from "@/lib/open-meteo";

describe("GET /api/geocode", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("returns an empty array for short queries", async () => {
    const response = await GET(new Request("http://localhost/api/geocode?query=n"));
    expect(await response.json()).toEqual([]);
  });

  it("returns normalized places", async () => {
    vi.mocked(searchPlaces).mockResolvedValueOnce([
      {
        id: "new-york",
        name: "New York",
        admin1: "New York",
        country: "United States",
        latitude: 40.7128,
        longitude: -74.006,
        timezone: "America/New_York",
      },
    ]);

    const response = await GET(
      new Request("http://localhost/api/geocode?query=new%20york"),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toHaveLength(1);
  });
});
