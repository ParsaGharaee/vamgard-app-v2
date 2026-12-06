import type { VerifyData } from "@/src/components/verify/types";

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

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** TODO: جایگزین با API واقعی (تطابق شاهکار موبایل و کد ملی) */
export async function checkNationalCodeMobile(
  _nationalCode: string,
  _mobile: string,
): Promise<{ ok: boolean; message?: string }> {
  await sleep(600);
  return { ok: true };
}

/** TODO: جایگزین با API واقعی؛ فرم‌دیتا شامل ویدیو و مدارک است */
export async function submitVerification(data: VerifyData, items: string[]) {
  const fd = new FormData();
  fd.append("items", JSON.stringify(items));
  Object.entries(data).forEach(([key, value]) => {
    if (value === null || value === "") return;
    fd.append(key, value as string | Blob);
  });
  // const res = await fetch("/api/verify", { method: "POST", body: fd });
  // if (!res.ok) throw new Error("submit failed");
  await sleep(900);
}

const VERIFIED_KEY = "verify:done";

/** بعد از ارسال موفق مدارک صدا زده می‌شود؛ TODO: بهتر است وضعیت از سرور بیاید */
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
