import type { Report } from "./resultStore";

export type Analysis = {
  summary: string; // جمع‌بندی
  risks: string[]; // موارد نیازمند توجه
  positives: string[]; // نکات مثبت
  suggestions: string[]; // پیشنهادها
  isSample?: boolean; // خروجی آزمایشی است، نه هوش مصنوعی
};

// تحلیل آزمایشی با قواعد ساده؛ بعداً با درخواست به سرور (مدل هوش مصنوعی) جایگزین شود
export async function analyzeReport({ items, data }: Report): Promise<Analysis> {
  await new Promise((resolve) => setTimeout(resolve, 3500));

  const risks: string[] = [];
  const positives: string[] = [];
  let missing = false;

  // فقط نتیجه‌ی DONE بررسی می‌شود؛ نبودِ داده به معنی پاک بودن نیست
  const get = <T,>(r?: { status: string; result: T }) => {
    if (r?.status === "DONE") return r.result;
    missing = true;
    return null;
  };

  if (items.includes("bouncedCheque")) {
    const r = get(data.backCheques);
    if (r?.chequeList.length) risks.push("سابقه‌ی چک برگشتی ثبت شده است.");
    else if (r) positives.push("چک برگشتی ثبت نشده است.");
  }

  if (items.includes("loans")) {
    const r = get(data.facilities);
    if (r) {
      const late =
        Number(r.facilityPastExpiredTotalAmount) +
        Number(r.facilityDeferredTotalAmount) +
        Number(r.facilitySuspiciousTotalAmount);
      if (late > 0) risks.push("بدهی بانکی پرداخت‌نشده وجود دارد.");
      else positives.push("در جمع تسهیلات، معوقه‌ای ثبت نشده است.");
    }
  }

  if (items.includes("guarantees")) {
    const r = get(data.guarantees);
    if (r?.debtorList.length) risks.push("تعهد ضمانت ثبت‌شده دارد که می‌تواند به بدهی تبدیل شود.");
    else if (r) positives.push("تعهد ضمانتی ثبت نشده است.");
  }

  if (items.includes("taxDebt")) {
    const r = get(data.tax);
    if (r?.debts.some((d) => d.debtAmount > 0)) risks.push("بدهی مالیاتی ثبت شده است.");
    else if (r) positives.push("بدهی مالیاتی ثبت نشده است.");
  }

  if (items.includes("sana")) {
    const r = get(data.sana);
    if (r && String(r.registered) === "true") positives.push("در سامانه ثنا ثبت‌نام دارد.");
  }

  const summary = risks.length
    ? "در این گزارش مواردی دیده می‌شود که پیش از معامله باید بررسی شوند."
    : missing
      ? "بخشی از نتایج دریافت نشده و جمع‌بندی کامل ممکن نیست."
      : "در بخش‌های بررسی‌شده، مورد پرخطری دیده نشد.";

  const suggestions = [
    ...(risks.length ? ["درباره‌ی موارد ثبت‌شده توضیح و مدرک تسویه بخواهید.", "تضمین معتبر دریافت کنید."] : []),
    ...(missing ? ["استعلام بخش‌های ناقص را دوباره انجام دهید."] : []),
    "تصمیم نهایی را فقط بر پایه‌ی این تحلیل نگیرید.",
  ];

  return { summary, risks, positives, suggestions, isSample: true };
}
