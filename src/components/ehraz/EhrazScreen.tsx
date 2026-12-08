// src/components/ehraz/EhrazScreen.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import type { VerifyData } from "@/src/components/verify/types";
import { useVideoRecorder } from "../verify/useVideoRecorder";
import { isValidNationalCode, toEnDigits } from "../verify/nationalCode";
import { markVerified, submitVerification } from "../verify/verifyApi";
import { Dropdown, type Option } from "./Dropdown";

/* ───────── ثابت‌ها (ترتیب مهم است: toFa قبل از OPTIONها) ───────── */
const MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];
const MAX_YEAR = 1387; // حداقل ۱۸ سال
const YEARS = Array.from(
  { length: MAX_YEAR - 1310 + 1 },
  (_, i) => MAX_YEAR - i,
);

const toFa = (v: string | number) =>
  String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

const DAY_OPTIONS: Option[] = Array.from({ length: 31 }, (_, i) => ({
  value: String(i + 1),
  label: toFa(i + 1),
}));
const MONTH_OPTIONS: Option[] = MONTHS.map((m, i) => ({
  value: String(i + 1),
  label: m,
}));
const YEAR_OPTIONS: Option[] = YEARS.map((y) => ({
  value: String(y),
  label: toFa(y),
}));

const fmtTime = (s: number) =>
  toFa(
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`,
  );

const MAX_SECONDS = 90;

type Info = {
  name: string;
  nationalCode: string;
  mobile: string;
  y: string;
  m: string;
  d: string;
};

const field =
  "surface h-12 w-full rounded-2xl px-4 text-[13px] font-bold text-ink outline-none transition-colors focus:border-brand/50";

/* ───────── آیکون‌ها ───────── */
const Icon = {
  back: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  ),
  camera: (
    <svg
      width="34"
      height="34"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M23 7l-7 5 7 5V7z" />
      <rect x="1" y="5" width="15" height="14" rx="3" />
    </svg>
  ),
  clock: (
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
  shield: (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3l8 3v6c0 4.5-3.2 8.2-8 9-4.8-.8-8-4.5-8-9V6l8-3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  ),
};

export function EhrazScreen() {
  const router = useRouter();
  const params = useSearchParams();

  // صفحه‌ای که کاربر از آن آمده (لیست خدمات)؛ فقط مسیر داخلی پذیرفته می‌شود
  const rawFrom = params.get("from") ?? "";
  const backTo =
    rawFrom.startsWith("/") && !rawFrom.startsWith("//")
      ? rawFrom
      : "/?tab=services";

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [info, setInfo] = useState<Info>({
    name: "",
    nationalCode: "",
    mobile: "",
    y: "",
    m: "",
    d: "",
  });
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const rec = useVideoRecorder(MAX_SECONDS);
  const liveRef = useRef<HTMLVideoElement | null>(null);

  // اتصال استریم زنده به المنت ویدیو
  useEffect(() => {
    if (liveRef.current) liveRef.current.srcObject = rec.stream;
  }, [rec.stream, rec.status]);

  // بستن دوربین هنگام خروج از صفحه
  const { close } = rec;
  useEffect(() => close, [close]);

  /* ───────── اعتبارسنجی مرحله ۱ ───────── */
  const mobileEn = toEnDigits(info.mobile).trim();
  const errors = {
    name:
      info.name.trim().split(/\s+/).filter(Boolean).length < 2
        ? "نام و نام خانوادگی را کامل وارد کنید"
        : "",
    nationalCode: isValidNationalCode(info.nationalCode)
      ? ""
      : "کد ملی معتبر نیست",
    mobile: /^09\d{9}$/.test(mobileEn)
      ? ""
      : "شماره موبایل معتبر نیست (مثال: ۰۹۱۲۳۴۵۶۷۸۹)",
    birth: info.y && info.m && info.d ? "" : "تاریخ تولد را کامل انتخاب کنید",
  };
  const valid =
    !errors.name && !errors.nationalCode && !errors.mobile && !errors.birth;

  const goStep2 = () => {
    setTouched(true);
    if (valid) setStep(2);
  };

  /* ───────── متن ویدیو ───────── */
  const today = useMemo(
    () =>
      new Intl.DateTimeFormat("fa-IR", {
        calendar: "persian",
        year: "numeric",
        month: "long",
        day: "numeric",
      }).format(new Date()),
    [],
  );
  const birthText = `${toFa(info.d)} ${MONTHS[Number(info.m) - 1] ?? ""} ${toFa(info.y)}`;

  /* ───────── ارسال ───────── */
  const submit = async () => {
    if (!rec.result) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const ext = rec.result.blob.type.includes("mp4") ? "mp4" : "webm";
      const video = new File([rec.result.blob], `ehraz.${ext}`, {
        type: rec.result.blob.type,
      });

      const data = {
        fullName: info.name.trim(),
        nationalCode: toEnDigits(info.nationalCode).trim(),
        mobile: mobileEn,
        birthDate: `${info.y}/${info.m.padStart(2, "0")}/${info.d.padStart(2, "0")}`,
        video,
      } as unknown as VerifyData;

      await submitVerification(data, []);
      markVerified();
      rec.close();
      setStep(3);
    } catch (e) {
      console.error("verify submit failed:", e);
      setSubmitError(
        e instanceof Error && e.message
          ? e.message
          : "ارسال انجام نشد. اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const onBack = () => {
    if (step === 2 && rec.status !== "recording") {
      rec.close();
      setStep(1);
    } else if (step === 1) {
      router.back();
    }
  };

  /* ───────── UI ───────── */
  return (
    <div className="min-h-dvh bg-bg animate-in fade-in duration-300">
      {/* هدر */}
      <header className="sticky top-0 z-20 border-b border-line/10 bg-bg/95 backdrop-blur-md">
        <div className="flex h-14 items-center gap-2 px-4">
          {step !== 3 ? (
            <button
              onClick={onBack}
              disabled={rec.status === "recording"}
              aria-label="بازگشت"
              className="surface grid h-9 w-9 place-items-center rounded-xl text-ink transition-transform active:scale-90 disabled:opacity-40"
            >
              {Icon.back}
            </button>
          ) : (
            <span className="h-9 w-9" />
          )}
          <h1 className="flex-1 text-center text-[14px] font-extrabold">
            احراز هویت
          </h1>
          <span className="h-9 w-9" />
        </div>

        {/* مراحل */}
        <div className="flex items-center gap-2 px-6 pb-3">
          {["اطلاعات", "ویدیو", "پایان"].map((label, i) => {
            const n = i + 1;
            const done = step > n;
            const active = step === n;
            return (
              <div key={label} className="flex flex-1 flex-col gap-1.5">
                <div
                  className={`h-1 rounded-full transition-colors duration-300 ${done || active ? "bg-brand" : "bg-line/10"}`}
                />
                <span
                  className={`text-[10px] font-bold ${active ? "text-brand" : "text-silver"}`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </header>

      <main className="px-4 pb-10 pt-5">
        {/* ───── مرحله ۱: اطلاعات ───── */}
        {step === 1 && (
          <div className="flex flex-col gap-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div>
              <h2 className="text-[16px] font-extrabold">اطلاعات هویتی</h2>
              <p className="mt-1.5 text-[12px] leading-6 text-silver">
                اطلاعات را دقیقاً مطابق مدارک هویتی‌ات وارد کن. در مرحله بعد از
                روی همین اطلاعات یک متن می‌سازیم که باید جلوی دوربین بخوانی.
              </p>
            </div>

            <label className="flex flex-col gap-2">
              <span className="text-[12px] font-bold">نام و نام خانوادگی</span>
              <input
                value={info.name}
                onChange={(e) => setInfo({ ...info, name: e.target.value })}
                placeholder="مثلاً علی رضایی"
                autoComplete="name"
                className={field}
              />
              {touched && errors.name && (
                <span className="text-[11px] font-semibold text-red-500">
                  {errors.name}
                </span>
              )}
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-[12px] font-bold">کد ملی</span>
              <input
                value={info.nationalCode}
                onChange={(e) =>
                  setInfo({ ...info, nationalCode: e.target.value })
                }
                placeholder="۰۰۱۲۳۴۵۶۷۸"
                inputMode="numeric"
                maxLength={10}
                dir="ltr"
                className={`${field} text-right`}
              />
              {touched && errors.nationalCode && (
                <span className="text-[11px] font-semibold text-red-500">
                  {errors.nationalCode}
                </span>
              )}
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-[12px] font-bold">شماره موبایل</span>
              <input
                value={info.mobile}
                onChange={(e) => setInfo({ ...info, mobile: e.target.value })}
                placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={11}
                dir="ltr"
                className={`${field} text-right`}
              />
              {touched && errors.mobile && (
                <span className="text-[11px] font-semibold text-red-500">
                  {errors.mobile}
                </span>
              )}
            </label>

            <div className="flex flex-col gap-2">
              <span className="text-[12px] font-bold">تاریخ تولد</span>
              <div className="grid grid-cols-[1fr_1.5fr_1.2fr] gap-2">
                <Dropdown
                  title="روز تولد"
                  placeholder="روز"
                  value={info.d}
                  options={DAY_OPTIONS}
                  onChange={(d) => setInfo({ ...info, d })}
                  invalid={touched && !info.d}
                />
                <Dropdown
                  title="ماه تولد"
                  placeholder="ماه"
                  value={info.m}
                  options={MONTH_OPTIONS}
                  onChange={(m) => setInfo({ ...info, m })}
                  invalid={touched && !info.m}
                />
                <Dropdown
                  title="سال تولد"
                  placeholder="سال"
                  value={info.y}
                  options={YEAR_OPTIONS}
                  onChange={(y) => setInfo({ ...info, y })}
                  invalid={touched && !info.y}
                />
              </div>
              {touched && errors.birth && (
                <span className="text-[11px] font-semibold text-red-500">
                  {errors.birth}
                </span>
              )}
            </div>

            <button
              onClick={goStep2}
              className="mt-2 h-12 w-full rounded-2xl bg-brand text-[14px] font-extrabold text-white transition-transform active:scale-[0.97]"
            >
              ادامه
            </button>
          </div>
        )}

        {/* ───── مرحله ۲: ویدیو ───── */}
        {step === 2 && (
          <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div>
              <h2 className="text-[16px] font-extrabold">ضبط ویدیو</h2>
              <p className="mt-1.5 text-[12px] leading-6 text-silver">
                چهره‌ات کامل داخل کادر باشد، در جای روشن بایست و متن زیر را واضح
                بخوان.
              </p>
            </div>

            {/* قاب دوربین / پخش */}
            <div className="relative mx-auto aspect-[3/4] w-full max-w-[340px] overflow-hidden rounded-3xl bg-accent/20">
              {(rec.status === "ready" || rec.status === "recording") && (
                <video
                  ref={liveRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full -scale-x-100 object-cover"
                />
              )}

              {rec.status === "recorded" && rec.result && (
                <video
                  src={rec.result.url}
                  controls
                  playsInline
                  className="h-full w-full object-cover"
                />
              )}

              {(rec.status === "idle" ||
                rec.status === "requesting" ||
                rec.status === "error") && (
                <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-bg">
                    {Icon.camera}
                  </div>

                  <p className="mt-5 text-[14px] font-extrabold">
                    {rec.status === "requesting"
                      ? "در حال باز کردن دوربین..."
                      : rec.status === "error"
                        ? "دسترسی به دوربین برقرار نشد"
                        : "برای شروع، دوربین را باز کنید"}
                  </p>

                  <p className="mt-2 max-w-[230px] text-[11px] leading-6">
                    {rec.status === "requesting"
                      ? "لطفاً منتظر بمانید و دسترسی دوربین را تأیید کنید."
                      : rec.status === "error"
                        ? rec.error
                        : "برای ضبط ویدیوی احراز هویت، دکمه باز کردن دوربین را بزنید."}
                  </p>
                </div>
              )}

              {/* تایمر و نوار پیشرفت */}
              {rec.status === "recording" && (
                <>
                  <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                    {fmtTime(rec.elapsed)}
                  </div>

                  <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                    <div
                      className="h-full bg-red-500 transition-[width] duration-300"
                      style={{
                        width: `${Math.min(100, (rec.elapsed / MAX_SECONDS) * 100)}%`,
                      }}
                    />
                  </div>
                </>
              )}
            </div>

            {/* متن قابل خواندن */}
            <div className="surface rounded-2xl p-4">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold text-brand">
                {Icon.shield}
                متن را بخوان
              </div>

              <p className="text-[14px] font-semibold leading-8 text-ink">
                سلام، من <b className="text-brand">{info.name.trim()}</b> هستم،
                متولد <b className="text-brand">{birthText}</b>. شماره موبایل من{" "}
                <b className="text-brand">{toFa(mobileEn)}</b> است و امروز{" "}
                <b className="text-brand">{today}</b> با رضایت کامل و آگاهانه،
                این ویدیو را برای احراز هویت و استفاده از خدمات اعتبارسنجی ضبط
                می‌کنم.
              </p>
            </div>

            {submitError && (
              <p className="rounded-xl bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-500">
                {submitError}
              </p>
            )}

            {/* دکمه باز کردن دوربین */}
            {(rec.status === "idle" ||
              rec.status === "error" ||
              rec.status === "requesting") && (
              <button
                onClick={rec.openCamera}
                disabled={rec.status === "requesting"}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-[14px] font-extrabold text-white transition-all active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {rec.status === "requesting" ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    در حال اتصال...
                  </>
                ) : rec.status === "error" ? (
                  "تلاش دوباره"
                ) : (
                  <>
                    {Icon.camera}
                    باز کردن دوربین
                  </>
                )}
              </button>
            )}

            {/* شروع ضبط */}
            {rec.status === "ready" && (
              <button
                onClick={rec.start}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-red-500 text-[14px] font-extrabold text-white shadow-lg shadow-red-500/20 transition-all hover:bg-red-600 active:scale-[0.97]"
              >
                <span className="h-3 w-3 rounded-full bg-white" />
                شروع ضبط
              </button>
            )}

            {/* پایان ضبط */}
            {rec.status === "recording" && (
              <button
                onClick={rec.stop}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-red-600 text-[14px] font-extrabold text-white shadow-lg shadow-red-500/25 transition-all hover:bg-red-700 active:scale-[0.97]"
              >
                <span className="h-3 w-3 rounded-[3px] bg-white" />
                پایان ضبط
              </button>
            )}

            {/* ضبط مجدد و ارسال */}
            {rec.status === "recorded" && (
              <div className="grid grid-cols-[1fr_1.6fr] gap-2.5">
                <button
                  onClick={rec.retake}
                  disabled={submitting}
                  className="surface h-12 rounded-2xl text-[13px] font-extrabold text-ink transition-transform active:scale-[0.97] disabled:opacity-50"
                >
                  ضبط مجدد
                </button>

                <button
                  onClick={submit}
                  disabled={submitting}
                  className="h-12 rounded-2xl bg-brand text-[14px] font-extrabold text-white transition-transform active:scale-[0.97] disabled:opacity-60"
                >
                  {submitting ? "در حال ارسال..." : "ذخیره و ارسال"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ───── مرحله ۳: منتظر تأیید کارشناس ───── */}
        {step === 3 && (
          <div className="flex flex-col items-center gap-4 pt-16 text-center animate-in zoom-in-95 fade-in duration-300">
            <div className="grid h-20 w-20 place-items-center rounded-full bg-amber-500/10 text-amber-500">
              {Icon.clock}
            </div>
            <h2 className="text-[17px] font-extrabold">
              مدارک ارسال شد، منتظر تأیید کارشناس
            </h2>
            <p className="max-w-[290px] text-[12px] leading-6 text-silver">
              ویدیو و اطلاعات تو دریافت شد و در حال بررسی توسط کارشناس است. بعد
              از تأیید می‌توانی از خدمات استفاده کنی. تا آن موقع خدمات نیازمند
              احراز هویت قفل می‌مانند.
            </p>
            <button
              onClick={() => router.replace(backTo)}
              className="mt-4 h-12 w-full rounded-2xl bg-brand text-[14px] font-extrabold text-white transition-transform active:scale-[0.97]"
            >
              بازگشت به خدمات
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
