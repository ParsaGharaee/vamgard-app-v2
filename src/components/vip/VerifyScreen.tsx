"use client";

import { useState } from "react";
import { ArrowRight, Check, Smartphone } from "lucide-react";
import { inquiryItems, type InquiryId } from "./inquiryData";
import {
  isValidNationalCode,
  money,
  normalizePhone,
  toEnDigits,
} from "./utils";
import { InquiryLoading } from "./InquiryLoading";

type Props = {
  items: InquiryId[]; // استعلام‌های انتخاب‌شده در مرحله‌ی قبل
  balance?: number; // موجودی کیف پول (تومان)
  onBack?: () => void;
  onTopUp?: () => void;
  // باید Promise برگرداند تا لودینگ تا پایان درخواست بماند
  // اگر هیچ استعلامی شماره نخواهد، phone رشته‌ی خالی است
  onSubmit?: (data: {
    nationalCode: string;
    phone: string;
    items: InquiryId[];
  }) => Promise<void>;
};

export function VerifyScreen({
  items,
  balance = 0,
  onBack,
  onTopUp,
  onSubmit,
}: Props) {
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // موارد اجباری همیشه حساب می‌شوند، حتی اگر در آدرس نباشند
  const chosen = inquiryItems.filter((i) => i.required || items.includes(i.id));
  const total = chosen.reduce((sum, i) => sum + i.price, 0);
  const needed = Math.max(total, ...chosen.map((i) => i.minBalance ?? 0));
  const shortage = Math.max(0, needed - balance);

  // فقط اگر حداقل یکی از استعلام‌های انتخابی شماره بخواهد، فیلد تماس نشان داده می‌شود
  const needsPhone = chosen.some((i) => i.needsPhone);
  const phoneItems = chosen.filter((i) => i.needsPhone);

  const codeValid = isValidNationalCode(code);
  const codeError = code.length === 10 && !codeValid;
  const phoneValid = /^09\d{9}$/.test(phone);
  // خطا فقط وقتی نشان داده شود که شروع شماره اشتباه است یا ۱۱ رقم کامل شده
  const phoneError =
    (phone.length >= 2 && !phone.startsWith("09")) ||
    (phone.length === 11 && !phoneValid);

  const submit = async () => {
    if (loading) return; // جلوگیری از ارسال دوباره
    setLoading(true);
    setError("");
    try {
      await onSubmit?.({
        nationalCode: code,
        // اگر شماره لازم نیست، چیزی ارسال نمی‌شود
        phone: needsPhone ? phone : "",
        items: chosen.map((i) => i.id),
      });
    } catch {
      setError("دریافت استعلام با خطا مواجه شد. لطفاً دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="bg-bg px-4 pt-4">
      {/* بازگشت و عنوان */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="بازگشت"
          className="surface grid h-10 w-10 shrink-0 place-items-center rounded-2xl active:scale-95"
        >
          <ArrowRight size={20} />
        </button>
        <h1 className="text-lg font-black">اطلاعات استعلام‌شونده</h1>
      </div>

      {/* خلاصه‌ی انتخاب‌ها */}
      <div className="surface mt-4 rounded-3xl p-4">
        <h2 className="text-sm font-extrabold">استعلام‌های انتخابی</h2>
        <ul className="mt-3 space-y-2">
          {chosen.map(({ id, title, price, icon: Icon }) => (
            <li key={id} className="flex items-center gap-2.5 text-xs">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand/10 text-accent">
                <Icon size={16} />
              </span>
              <span className="flex-1 font-bold">{title}</span>
              <span className="text-silver">{money(price)} تومان</span>
            </li>
          ))}
        </ul>
      </div>

      {/* ورودی کد ملی: ده خانه‌ی جدا روی یک اینپوت نامرئی */}
      <div className="surface mt-4 rounded-3xl p-4">
        <label htmlFor="national-code" className="text-sm font-extrabold">
          کد ملی
        </label>

        <div dir="ltr" className="group relative mt-3">
          <input
            id="national-code"
            value={code}
            // محدودیت طول بعد از پاک‌سازی اعمال می‌شود تا پِیست خراب نشود
            onChange={(e) => setCode(toEnDigits(e.target.value).slice(0, 10))}
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={codeError}
            className="absolute inset-0 z-10 h-full w-full cursor-text text-base opacity-0"
          />
          <div aria-hidden className="grid grid-cols-10 gap-1">
            {Array.from({ length: 10 }, (_, i) => (
              <span
                key={i}
                className={`grid h-10 place-items-center rounded-lg border text-base font-black transition ${
                  codeError
                    ? "border-red-500"
                    : codeValid
                      ? "border-brand bg-brand/10"
                      : i === code.length
                        ? "border-silver/30 group-focus-within:border-brand group-focus-within:ring-2 group-focus-within:ring-brand/30"
                        : "border-silver/30"
                }`}
              >
                {code[i] ? Number(code[i]).toLocaleString("fa-IR") : ""}
              </span>
            ))}
          </div>
        </div>

        <p
          className={`mt-2 text-[10.5px] ${codeError ? "text-red-500" : "text-silver"}`}
        >
          {codeError ? "کد ملی معتبر نیست" : "کد ملی ده رقمی را وارد کنید"}
        </p>
      </div>

      {/* شماره موبایل؛ فقط وقتی یکی از استعلام‌های انتخابی شماره بخواهد */}
      {needsPhone && (
        <div className="surface mt-3 rounded-3xl p-4">
          <label htmlFor="phone" className="text-sm font-extrabold">
            شماره موبایل
          </label>

          <div
            dir="ltr"
            className={`mt-3 flex items-center gap-2.5 rounded-2xl border px-3 transition ${
              phoneError
                ? "border-red-500"
                : phoneValid
                  ? "border-brand bg-brand/10"
                  : "border-silver/30 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30"
            }`}
          >
            <Smartphone size={20} className="shrink-0 text-accent" />
            <input
              id="phone"
              type="tel"
              value={
                phone &&
                phone.replace(/\d/g, (d) => Number(d).toLocaleString("fa-IR"))
              }
              onChange={(e) => setPhone(normalizePhone(e.target.value))}
              inputMode="numeric"
              autoComplete="tel"
              placeholder="۰۹۱۲۳۴۵۶۷۸۹"
              aria-invalid={phoneError}
              className="h-11 w-full min-w-0 bg-transparent text-base font-black tracking-widest outline-none placeholder:font-medium placeholder:text-silver/50"
            />
            {phoneValid && (
              <Check
                size={18}
                strokeWidth={3}
                className="shrink-0 text-accent"
              />
            )}
          </div>

          <p
            className={`mt-2 text-[10.5px] ${phoneError ? "text-red-500" : "text-silver"}`}
          >
            {phoneError
              ? "شماره موبایل معتبر نیست"
              : `برای «${phoneItems.map((i) => i.title).join("، ")}» لازم است؛ شماره‌ی ۱۱ رقمی که با ۰۹ شروع می‌شود`}
          </p>
        </div>
      )}

      {/* نوار پرداخت چسبیده به پایین */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-4 bg-bg px-4 pb-4 pt-2">
        <div className="surface rounded-3xl p-3.5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-[10.5px] text-silver">
                موجودی: {money(balance)} تومان
              </div>
              <div className="text-xl font-black text-accent">
                {money(total)}{" "}
                <span className="text-[11px] text-silver">تومان</span>
              </div>
            </div>
            {shortage > 0 && (
              <button
                type="button"
                onClick={onTopUp}
                className="rounded-full bg-accent px-3.5 py-2 text-[11px] font-bold text-onaccent active:scale-95"
              >
                افزایش {money(shortage)} تومان
              </button>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="mt-3 text-center text-[11px] font-bold text-red-500"
            >
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={
              loading ||
              !codeValid ||
              (needsPhone && !phoneValid) ||
              shortage > 0
            }
            onClick={submit}
            className="mt-3 w-full rounded-2xl bg-brand py-3 text-sm font-black text-white transition active:scale-[0.98] disabled:opacity-40"
          >
            استعلام جامع
          </button>
        </div>
      </div>

      {loading && <InquiryLoading items={chosen.map((i) => i.id)} />}
    </div>
  );
}
