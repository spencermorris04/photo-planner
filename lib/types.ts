export type SpotSource = "search" | "coords" | "current";

export type Phase = "sunrise" | "sunset";

export type PhotoRating = "Excellent" | "Good" | "Fair" | "Poor";

export interface Spot {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  source: SpotSource;
}

export interface SearchPlace {
  id: string;
  name: string;
  admin1: string | null;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string | null;
}

export interface HourlyForecastPoint {
  time: string;
  instant: string;
  weatherCode: number | null;
  cloudCover: number | null;
  cloudCoverLow: number | null;
  precipitationProbability: number | null;
  precipitation: number | null;
  visibility: number | null;
  windSpeed: number | null;
  windGusts: number | null;
}

export interface DailySunTimes {
  date: string;
  sunrise: string;
  sunset: string;
  weatherCode: number | null;
  temperatureMax: number | null;
  temperatureMin: number | null;
  apparentTemperatureMax: number | null;
  apparentTemperatureMin: number | null;
  precipitationProbabilityMax: number | null;
  precipitationHours: number | null;
  windSpeedMax: number | null;
}

export interface ForecastBundle {
  timezone: string;
  horizonDays: number;
  hourly: HourlyForecastPoint[];
  daily: DailySunTimes[];
}

export interface ScoreBreakdown {
  skyTexture: number;
  horizonClarity: number;
  dryness: number;
  visibility: number;
  wind: number;
  availableWeight: 100;
}

export interface WindowMetrics {
  sampleCount: number;
  cloudCover: number;
  cloudCoverLow: number;
  precipitationProbability: number;
  precipitation: number;
  visibility: number;
  windSpeed: number;
  windGusts: number;
}

export interface PhotoWindow {
  id: string;
  spotId: string;
  date: string;
  phase: Phase;
  start: string;
  end: string;
  anchorTime: string;
  score: number;
  rating: PhotoRating;
  summary: string;
  reasons: string[];
  hidden: boolean;
  breakdown: ScoreBreakdown;
  metrics: WindowMetrics;
}

export interface DailyPlan {
  date: string;
  sunrise: string;
  sunset: string;
  weatherCode: number | null;
  temperatureMax: number | null;
  temperatureMin: number | null;
  apparentTemperatureMax: number | null;
  apparentTemperatureMin: number | null;
  precipitationProbabilityMax: number | null;
  precipitationHours: number | null;
  windSpeedMax: number | null;
  morningWindow: PhotoWindow;
  eveningWindow: PhotoWindow;
  bestWindowId: string;
}

export interface DailyForecast {
  date: string;
  sunrise: string;
  sunset: string;
  weatherCode: number | null;
  temperatureMax: number | null;
  temperatureMin: number | null;
  apparentTemperatureMax: number | null;
  apparentTemperatureMin: number | null;
  precipitationProbabilityMax: number | null;
  precipitationHours: number | null;
  windSpeedMax: number | null;
}

export interface CurrentSummary {
  summary: string;
  nextWindow: PhotoWindow | null;
  visibleWindowCount: number;
}

export interface SpotPlan {
  spot: Spot;
  timezone: string;
  currentSummary: CurrentSummary;
  bestWindows: PhotoWindow[];
  forecastDays: DailyForecast[];
  dailyPlans: DailyPlan[];
  error?: string;
  issues?: string[];
}

export interface PhotoPlanResponse {
  generatedAt: string;
  horizonDays: number;
  spots: SpotPlan[];
}
