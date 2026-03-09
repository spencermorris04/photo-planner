import {
  STORAGE_KEY,
  loadStoredSpots,
  migrateStoredSpots,
  persistStoredSpots,
  removeStoredSpot,
  upsertStoredSpot,
} from "@/lib/storage";
import type { Spot } from "@/lib/types";

const sampleSpot: Spot = {
  id: "sample",
  name: "Sample",
  latitude: 1,
  longitude: 2,
  source: "coords",
};

describe("storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("migrates only valid stored spots", () => {
    expect(
      migrateStoredSpots([sampleSpot, { bad: true }, { ...sampleSpot, source: "bad" }]),
    ).toEqual([sampleSpot]);
  });

  it("persists and loads spots from localStorage", () => {
    persistStoredSpots([sampleSpot]);
    expect(window.localStorage.getItem(STORAGE_KEY)).toContain("Sample");
    expect(loadStoredSpots()).toEqual([sampleSpot]);
  });

  it("upserts and removes spots", () => {
    const updated = upsertStoredSpot([sampleSpot], { ...sampleSpot, name: "New Name" });
    expect(updated[0].name).toBe("New Name");
    expect(removeStoredSpot(updated, sampleSpot.id)).toEqual([]);
  });
});
