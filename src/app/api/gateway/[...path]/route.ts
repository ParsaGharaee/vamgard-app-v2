import { NextRequest, NextResponse } from "next/server";
import { gatewayKey } from "@/src/lib/gateway-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SESSION_HEADER = "x-app-session";

function upstreamBase() {
  const base = (process.env.NEXT_PUBLIC_VAMGARD_API || "https://vamgard.org").replace(/\/$/, "");
  return `${base}/api/app/v1`;
}

async function proxy(req: NextRequest, pathSegments: string[]) {
  const key = gatewayKey().trim();
  if (!key) {
    return NextResponse.json(
      { ok: false, error: "gateway_key_missing", hint: "Set VAMGARD_GATEWAY_KEY in .env.development or .env.local" },
      { status: 503 },
    );
  }

  const path = pathSegments.map((p) => encodeURIComponent(p)).join("/");
  const target = `${upstreamBase()}/${path}${req.nextUrl.search}`;

  const headers = new Headers();
  headers.set("Accept", "application/json");
  headers.set("X-App-Key", key);

  // Only trust explicit per-request session header — never shared cookies,
  // so concurrent localtunnel users don't inherit each other's account.
  const session = req.headers.get(SESSION_HEADER) || req.headers.get("X-App-Session");
  if (session) headers.set("X-App-Session", session);

  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);

  let body: BodyInit | undefined;
  if (req.method !== "GET" && req.method !== "HEAD") {
    body = await req.arrayBuffer();
  }

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body,
      cache: "no-store",
    });

    const text = await upstream.text();
    const resHeaders = new Headers();
    const ct = upstream.headers.get("content-type");
    if (ct) resHeaders.set("Content-Type", ct);
    resHeaders.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    resHeaders.set("Pragma", "no-cache");
    resHeaders.set("Vary", "X-App-Session, Authorization");

    // Never forward upstream Set-Cookie — keeps vamgard.org web sessions isolated from the app BFF.

    return new NextResponse(text || "{}", {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "upstream_unreachable", message: "سرور وام‌گرد در دسترس نیست." },
      { status: 502 },
    );
  }
}

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  return proxy(req, path);
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  return proxy(req, path);
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  return proxy(req, path);
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  return proxy(req, path);
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  return proxy(req, path);
}