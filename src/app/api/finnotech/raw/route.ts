import { NextRequest, NextResponse } from "next/server";
import { callFinnotechRaw } from "@/src/lib/finnotech/client";
import { mapFinnotechError } from "@/src/lib/finnotech/errors";
import {
  finnotechServices,
  getServiceById as getGenerated,
} from "@/src/lib/finnotech/catalog.generated";

export const runtime = "nodejs";

function normalizePathTemplate(path: string): string {
  return path
    .replace(/\/+$/, "")
    .replace(/\{nationalCode\}/g, "{nid}")
    .replace(/\{user\}/g, "{nid}")
    .replace(/\{cardNumber\}/g, "{card}");
}

function resolveScope(path: string, method: string, serviceId?: string): string {
  if (serviceId) {
    const svc = getGenerated(serviceId);
    if (svc?.scope) return svc.scope;
  }
  const needle = normalizePathTemplate(path);
  const hit =
    finnotechServices.find(
      (s) =>
        normalizePathTemplate(s.path) === needle &&
        s.method.toUpperCase() === method.toUpperCase(),
    ) ||
    finnotechServices.find((s) => normalizePathTemplate(s.path) === needle);
  return hit?.scope || "";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const method = String(body.method || "GET").toUpperCase();
    const path = String(body.path || "");
    if (!path.startsWith("/")) {
      return NextResponse.json({ ok: false, error: "path_invalid" }, { status: 400 });
    }

    const scope =
      String(body.scope || "") ||
      resolveScope(path, method, body.serviceId ? String(body.serviceId) : undefined);

    const result = await callFinnotechRaw({
      method,
      path,
      pathParams: (body.pathParams || {}) as Record<string, string>,
      query: (body.query || {}) as Record<string, string>,
      body: (body.body || {}) as Record<string, unknown>,
      scope,
      accessToken: body.accessToken as string | undefined,
    });

    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } catch (err: unknown) {
    const message = mapFinnotechError({
      message: err instanceof Error ? err.message : "خطای ناشناخته",
    });
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
