import type { VerifyData } from "@/src/components/verify/types";
import { inquireRaw, inquireUpload } from "@/src/lib/finnotech/api-client";

/* ───────── تنظیمات توسعه ───────── */

// تا وقتی endpoint واقعی KYC وصل نشده، درخواستی به فینوتک ارسال نمی‌شود.
// برای وصل کردن API واقعی: NEXT_PUBLIC_MOCK_VERIFY=false (و ری‌استارت سرور dev)
const MOCK_VERIFY = true;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ───────── آیتم‌های انتخاب‌شده ───────── */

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

/* ───────── شاهکار ───────── */

function asBool(value: unknown): boolean {
  if (value === true) return true;
  const s = String(value ?? "")
    .toLowerCase()
    .trim();
  return (
    s === "true" || s === "yes" || s === "valid" || s === "matched" || s === "1"
  );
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

/* ───────── ارسال مدارک ───────── */

/** ارسال ویدیو زنده + مدارک برای KYC فینوتک */
export async function submitVerification(data: VerifyData, items: string[]) {
  if (!data.video) {
    throw new Error("ویدیو احراز هویت الزامی است.");
  }
  if (!data.nationalCode) {
    throw new Error("کد ملی الزامی است.");
  }

  // حالت شبیه‌سازی (توسعه): هیچ درخواستی به فینوتک زده نمی‌شود
  if (MOCK_VERIFY) {
    // TODO: حذف شود وقتی endpoint واقعی KYC مشخص شد
    console.info("[mock] verification submitted:", {
      nationalCode: data.nationalCode,
      fullName: data.fullName,
      birthDate: data.birthDate,
      videoSize: data.video.size,
      items,
    });
    await sleep(900);
    return;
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

  // TODO: مسیرها حدسی‌اند؛ با مسیر دقیق مستندات فینوتک جایگزین شوند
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

/* ───────── وضعیت احراز هویت ───────── */

export type VerifyStatus = "none" | "pending" | "approved";

const STATUS_KEY = "verify:status";
const LEGACY_KEY = "verify:done"; // سازگاری با نسخه‌ی قبلی

/**
 * TODO: وضعیت واقعی باید از سرور بیاید (کارشناس تأیید می‌کند).
 * فعلاً در localStorage نگه داشته می‌شود.
 */
export function getVerifyStatus(): VerifyStatus {
  try {
    // اینو گزاشتم که تست کنیم ...
    // اگر روی 1 بزاری انگار کارشناس مدارک رو تایید کرده
    const VarmazoperTest = "0";
    if (VarmazoperTest === "1") return "approved";

    const s = localStorage.getItem(STATUS_KEY);
    if (s === "pending" || s === "approved") return s;
    // کاربرانی که با نسخه‌ی قبلی verified شده بودند
    if (localStorage.getItem(LEGACY_KEY) === "1") return "pending";
    return "none";
  } catch {
    return "none";
  }
}

export function setVerifyStatus(status: VerifyStatus) {
  try {
    localStorage.setItem(STATUS_KEY, status);
    localStorage.removeItem(LEGACY_KEY);
  } catch {}
}

/** بعد از ارسال موفق مدارک: منتظر تأیید کارشناس */
export function markVerified() {
  setVerifyStatus("pending");
}

/** فقط وقتی کارشناس تأیید کرده true است */
export function isVerified() {
  return getVerifyStatus() === "approved";
}
