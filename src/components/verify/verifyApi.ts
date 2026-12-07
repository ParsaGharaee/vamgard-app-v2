import type { VerifyData } from "@/src/components/verify/types";
import { inquireRaw, inquireUpload } from "@/src/lib/finnotech/api-client";

const ITEMS_KEY = "verify:items";

/** آیتم‌های انتخاب‌شده در صفحه‌ی استعلام را برای /verify نگه می‌دارد */
export function saveVerifyItems(ids: string[]) {
  try {
    sessionStorage.setItem(ITEMS_KEY, JSON.stringify(ids));
  } catch {}
}

export function loadVerifyItems(): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(ITEMS_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function asBool(value: unknown): boolean {
  if (value === true) return true;
  const s = String(value ?? "").toLowerCase().trim();
  return s === "true" || s === "yes" || s === "valid" || s === "matched" || s === "1";
}

/** تطابق شاهکار موبایل و کد ملی از طریق فینوتک */
export async function checkNationalCodeMobile(
  nationalCode: string,
  mobile: string,
): Promise<{ ok: boolean; message?: string }> {
  const live = await inquireRaw({
    method: "GET",
    path: "/facility/v2/clients/{clientId}/shahkar/verify",
    query: {
      mobile: String(mobile),
      nationalCode: String(nationalCode),
    },
    serviceId: "facility-shahkar-verify-get",
    scope: "facility:shahkar:get",
  });

  if (!live.ok) {
    return {
      ok: false,
      message:
        typeof live.error === "string"
          ? live.error
          : "خطا در استعلام شاهکار. لطفاً مجدداً تلاش کنید.",
    };
  }

  const payload =
    (live.result as { result?: Record<string, unknown> } | null)?.result ??
    (live.result as Record<string, unknown> | null) ??
    {};
  const matched = asBool(
    payload.isValid ?? payload.valid ?? payload.matched ?? payload.isMatched,
  );

  return matched
    ? { ok: true }
    : {
        ok: false,
        message: "شماره موبایل با کد ملی مطابقت ندارد.",
      };
}

/** ارسال ویدیو زنده + مدارک برای KYC فینوتک */
export async function submitVerification(data: VerifyData, items: string[]) {
  if (!data.video) {
    throw new Error("ویدیو احراز هویت الزامی است.");
  }
  if (!data.nationalCode) {
    throw new Error("کد ملی الزامی است.");
  }

  const fd = new FormData();
  fd.append("video", data.video);
  fd.append("nationalCode", data.nationalCode);
  if (data.birthDate) fd.append("birthDate", data.birthDate);
  if (data.fullName) fd.append("fullName", data.fullName);
  if (data.fatherName) fd.append("fatherName", data.fatherName);
  if (data.idCard) fd.append("nationalCardImage", data.idCard);
  if (data.licenseDoc) fd.append("licenseDoc", data.licenseDoc);
  if (data.gazette) fd.append("gazette", data.gazette);
  fd.append("items", JSON.stringify(items));
  fd.append("businessType", data.businessType || "");
  fd.append("businessName", data.businessName || "");
  fd.append("supportPhone", data.supportPhone || "");

  let live = await inquireUpload({
    method: "POST",
    path: "/kyc/v2/clients/{clientId}/compareLiveVideoWithNationalCard",
    formData: fd,
    scope: "kyc:compare-live-video-with-national-card-image:post",
  });

  if (!live.ok) {
    live = await inquireUpload({
      method: "POST",
      path: "/kyc/v2/clients/{clientId}/compareLiveVideoWithNationalCardImage",
      formData: fd,
      scope: "kyc:compare-live-video-with-national-card-image:post",
    });
  }

  if (!live.ok) {
    throw new Error(
      typeof live.error === "string"
        ? live.error
        : "ارسال مدارک احراز هویت ناموفق بود.",
    );
  }
}

const VERIFIED_KEY = "verify:done";

export function markVerified() {
  try {
    localStorage.setItem(VERIFIED_KEY, "1");
  } catch {}
}

export function isVerified() {
  try {
    return localStorage.getItem(VERIFIED_KEY) === "1";
  } catch {
    return false;
  }
}
