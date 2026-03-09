export interface ParsedCoordinates {
  latitude: number;
  longitude: number;
}

const COORDINATE_PATTERN =
  /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/;

export function parseCoordinateInput(input: string): ParsedCoordinates | null {
  const match = input.match(COORDINATE_PATTERN);
  if (!match) {
    return null;
  }

  const latitude = Number(match[1]);
  const longitude = Number(match[2]);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return null;
  }

  return { latitude, longitude };
}

export function buildSpotId(name: string, latitude: number, longitude: number) {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return `${slug || "spot"}-${latitude.toFixed(4)}-${longitude.toFixed(4)}`;
}
