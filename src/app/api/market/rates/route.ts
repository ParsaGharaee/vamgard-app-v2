import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SITE = (process.env.NEXT_PUBLIC_VAMGARD_API || "https://vamgard.org").replace(
  /\/$/,
  "",
);

/** Public site market rates → app BFF (avoids CORS). */
export async function GET() {
  try {
    const res = await fetch(`${SITE}/api/v1/market-rates?chartHours=48`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    const text = await res.text();
    return new NextResponse(text || "{}", {
      status: res.status,
      headers: {
        "Content-Type": res.headers.get("content-type") || "application/json",
        "Cache-Control": "public, max-age=60",
      },
    });
  } catch {
    return NextResponse.json(
      { enabled: false, error: "market_upstream_unreachable" },
      { status: 502 },
    );
  }
}
