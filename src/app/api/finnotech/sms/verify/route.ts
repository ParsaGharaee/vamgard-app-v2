import { NextRequest, NextResponse } from "next/server";
import { mapFinnotechError } from "@/src/lib/finnotech/errors";
import { smsToken, smsVerify } from "@/src/lib/finnotech/token";
import { getServiceById } from "@/src/lib/finnotech/catalog.generated";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mobile = String(body.mobile || "");
    const otp = String(body.otp || "");
    const trackId = body.trackId ? String(body.trackId) : undefined;
    const serviceId = String(body.serviceId || "");
    const nid = String(body.nid || body.nationalCode || "").replace(/\D/g, "");
    const service = getServiceById(serviceId);

    if (!/^\d{10}$/.test(nid)) {
      return NextResponse.json(
        { ok: false, error: "کد ملی برای تایید پیامکی الزامی است." },
        { status: 400 },
      );
    }

    const verified = await smsVerify({ mobile, otp, trackId, nid });
    const code = verified.code || verified.authorizationCode || verified.authCode;
    if (!code) {
      return NextResponse.json(
        { ok: false, error: "کد مجوز از فینوتک دریافت نشد.", result: verified },
        { status: 400 }
      );
    }

    const scopes =
      String(body.scopes || "").trim() || service?.scope || undefined;
    const accessToken = await smsToken({
      code: String(code),
      scopes,
      nid,
    });

    return NextResponse.json({ ok: true, accessToken, result: verified, nid });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        ok: false,
        error: mapFinnotechError({
          message: err instanceof Error ? err.message : "خطا در تایید کد پیامکی",
        }),
      },
      { status: 500 }
    );
  }
}
