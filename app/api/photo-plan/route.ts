import { NextResponse } from "next/server";
import { z } from "zod";

import { fetchForecast } from "@/lib/open-meteo";
import { buildSpotPlan } from "@/lib/photo-score";
import type { PhotoPlanResponse, SpotPlan } from "@/lib/types";

const spotSchema = z.object({
  id: z.string(),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  source: z.enum(["search", "coords", "current"]),
});

const requestSchema = z.object({
  spots: z.array(spotSchema).min(1).max(20),
  days: z.number().int().min(1).max(16).optional(),
});

export async function POST(request: Request) {
  try {
    const parsed = requestSchema.parse(await request.json());
    const days = parsed.days ?? 16;

    const settled = await Promise.allSettled(
      parsed.spots.map(async (spot) => {
        const forecast = await fetchForecast(spot, days);
        return buildSpotPlan(spot, forecast);
      }),
    );

    const spots: SpotPlan[] = settled.map((result, index) => {
      if (result.status === "fulfilled") {
        return result.value;
      }

      return {
        spot: parsed.spots[index],
        timezone: "UTC",
        currentSummary: {
          summary: "Forecast unavailable for this spot",
          nextWindow: null,
          visibleWindowCount: 0,
        },
        bestWindows: [],
        forecastDays: [],
        dailyPlans: [],
        error:
          result.reason instanceof Error
            ? result.reason.message
            : "Forecast unavailable for this spot.",
      };
    });

    const response: PhotoPlanResponse = {
      generatedAt: new Date().toISOString(),
      horizonDays: Math.max(...spots.map((spot) => spot.dailyPlans.length), 0),
      spots,
    };

    return NextResponse.json(response);
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : "Unable to build photo plan.",
      },
      { status: 400 },
    );
  }
}
