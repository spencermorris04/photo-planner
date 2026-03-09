import type { Spot } from "@/lib/types";

export const STORAGE_KEY = "photo-weather/spots:v1";

const spotShape = (value: unknown): value is Spot => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.latitude === "number" &&
    typeof candidate.longitude === "number" &&
    (candidate.source === "search" ||
      candidate.source === "coords" ||
      candidate.source === "current")
  );
};

export function migrateStoredSpots(raw: unknown): Spot[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw.filter(spotShape);
}

export function loadStoredSpots(): Spot[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    return migrateStoredSpots(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function persistStoredSpots(spots: Spot[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(spots));
}

export function upsertStoredSpot(spots: Spot[], nextSpot: Spot): Spot[] {
  const existingIndex = spots.findIndex((spot) => spot.id === nextSpot.id);
  if (existingIndex === -1) {
    return [...spots, nextSpot];
  }

  return spots.map((spot) => (spot.id === nextSpot.id ? nextSpot : spot));
}

export function removeStoredSpot(spots: Spot[], spotId: string): Spot[] {
  return spots.filter((spot) => spot.id !== spotId);
}
