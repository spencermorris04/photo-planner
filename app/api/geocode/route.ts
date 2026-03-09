import { NextResponse } from "next/server";

import { searchPlaces } from "@/lib/open-meteo";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("query")?.trim() ?? "";

  if (query.length < 2) {
    return NextResponse.json([]);
  }

  try {
    const places = await searchPlaces(query);
    return NextResponse.json(places);
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : "Failed to search locations.",
      },
      { status: 502 },
    );
  }
}
