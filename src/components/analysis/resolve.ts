import type { Analysis, AnalysisStatus } from "./analysis";

/**
 * تعیین نتیجه‌ی تحلیل با قیمت بازار.
 * ⚠️ در نسخه‌ی واقعی این کار باید سمت سرور و با داده‌ی کندل‌ها (های/لو) از یک
 * منبع قیمت معتبر انجام شود، نه توسط تحلیلگر و نه توسط مرورگر.
 * این تابع فقط برای نمونه‌ی محلی است.
 */
export function resolveByPrice(
  a: Analysis,
  price: number,
  nowMs: number,
): AnalysisStatus {
  if (a.status !== "open") return a.status;

  const isBuy = a.direction === "buy";
  if (isBuy ? price >= a.target : price <= a.target) return "hit_target";
  if (isBuy ? price <= a.stopLoss : price >= a.stopLoss) return "hit_stop";
  if (nowMs > new Date(a.expiresAt).getTime()) return "expired";
  return "open";
}

/** اعتبارسنجی سطوح قیمتی: برای خرید حد ضرر < ورود < هدف و برای فروش برعکس */
export function validateLevels(
  direction: "buy" | "sell",
  entry: number,
  target: number,
  stopLoss: number,
): string | null {
  if ([entry, target, stopLoss].some((v) => !Number.isFinite(v) || v <= 0)) {
    return "قیمت‌ها را کامل و به‌صورت عدد مثبت وارد کنید.";
  }
  if (direction === "buy" && !(stopLoss < entry && entry < target)) {
    return "برای خرید باید حد ضرر < ورود < هدف باشد.";
  }
  if (direction === "sell" && !(target < entry && entry < stopLoss)) {
    return "برای فروش باید هدف < ورود < حد ضرر باشد.";
  }
  return null;
}
