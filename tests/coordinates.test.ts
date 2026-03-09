import { buildSpotId, parseCoordinateInput } from "@/lib/coordinates";

describe("coordinates", () => {
  it("parses valid coordinates", () => {
    expect(parseCoordinateInput("40.7128, -74.0060")).toEqual({
      latitude: 40.7128,
      longitude: -74.006,
    });
  });

  it("rejects invalid coordinate strings", () => {
    expect(parseCoordinateInput("abc")).toBeNull();
    expect(parseCoordinateInput("91, 10")).toBeNull();
    expect(parseCoordinateInput("45, 181")).toBeNull();
  });

  it("builds a stable spot id", () => {
    expect(buildSpotId("Hudson Overlook", 40.7128, -74.006)).toBe(
      "hudson-overlook-40.7128--74.0060",
    );
  });
});
