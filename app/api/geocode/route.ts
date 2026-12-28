import { NextResponse } from "next/server";
import { drivingDistance, distanceToPoint } from "@/lib/delivery";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  if (params.has("lat") || params.has("lon")) {
    try {
      const distance = await distanceToPoint(Number(params.get("lat")), Number(params.get("lon")));
      if (distance > 500) throw Error("OUT_OF_RANGE");
      return NextResponse.json({ distance });
    } catch {
      return NextResponse.json({ error: "DISTANCE_UNAVAILABLE" }, { status: 422 });
    }
  }
  const address = params.get("q")?.trim();
  if (!address || address.length < 3 || address.length > 500) {
    return NextResponse.json({ error: "INVALID_ADDRESS" }, { status: 400 });
  }
  try {
    const distance = await drivingDistance(address);
    if (distance > 500) throw Error("OUT_OF_RANGE");
    return NextResponse.json({ distance });
  } catch {
    return NextResponse.json({ error: "DISTANCE_UNAVAILABLE" }, { status: 422 });
  }
}
