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

/** Multipart Finnotech relay (OCR / video KYC uploads). */
export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("multipart/form-data")) {
      return NextResponse.json(
        { ok: false, error: "برای آپلود باید multipart/form-data ارسال شود." },
        { status: 400 },
      );
    }
    const form = await req.formData();
    const path = String(form.get("path") || "");
    const method = String(form.get("method") || "POST").toUpperCase();
    const serviceId = form.get("serviceId") ? String(form.get("serviceId")) : undefined;
    const scopeHint = form.get("scope") ? String(form.get("scope")) : "";

    if (!path.startsWith("/")) {
      return NextResponse.json({ ok: false, error: "path_invalid" }, { status: 400 });
    }

    const upstream = new FormData();
    for (const [key, value] of form.entries()) {
      if (key === "path" || key === "method" || key === "serviceId" || key === "scope" || key === "query") {
        continue;
      }
      upstream.append(key, value);
    }

    let query: Record<string, string> = {};
    const queryRaw = form.get("query");
    if (typeof queryRaw === "string" && queryRaw) {
      try {
        query = JSON.parse(queryRaw) as Record<string, string>;
      } catch {
        /* ignore */
      }
    }

    const scope = scopeHint || resolveScope(path, method, serviceId);

    const result = await callFinnotechRaw({
      method,
      path,
      query,
      formData: upstream,
      scope,
    });

    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } catch (err: unknown) {
    const message = mapFinnotechError({
      message: err instanceof Error ? err.message : "خطای ناشناخته",
    });
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
