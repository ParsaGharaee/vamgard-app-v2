"use client";

import { useState } from "react";
import type {
  Analysis,
  Direction,
  Market,
} from "@/src/components/analysis/analysis";
import { MARKET_LABEL } from "@/src/components/analysis/format";
import { validateLevels } from "@/src/components/analysis/resolve";

/** حداکثر تعداد تحلیل باز همزمان برای هر تحلیلگر (جلوگیری از ثبت تحلیل‌های متضاد) */
export const MAX_OPEN = 5;

const TIMEFRAMES = [
  { label: "۴ ساعت", hours: 4 },
  { label: "۲۴ ساعت", hours: 24 },
  { label: "۳ روز", hours: 72 },
  { label: "۷ روز", hours: 168 },
];

interface Props {
  openCount: number; // تعداد تحلیل باز فعلی کاربر
  onPublish: (
    a: Omit<
      Analysis,
      "id" | "analystId" | "status" | "createdAt" | "expiresAt"
    > & { hours: number },
  ) => void;
}

// اندازه‌ی فونت ۱۶ پیکسل (text-base) تا iOS هنگام فوکوس روی ورودی زوم نکند
const field =
  "mt-1 h-11 w-full rounded-xl border border-line/10 bg-tile px-3 text-base text-ink placeholder:text-silver/60 outline-none focus:border-accent";

/** فرم ثبت تحلیل (موبایل) */
export default function PublishForm({ openCount, onPublish }: Props) {
  const [symbol, setSymbol] = useState("");
  const [market, setMarket] = useState<Market>("bourse");
  const [direction, setDirection] = useState<Direction>("buy");
  const [entry, setEntry] = useState("");
  const [target, setTarget] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [hours, setHours] = useState(24);
  const [summary, setSummary] = useState("");
  const [error, setError] = useState<string | null>(null);
  // تایید دو مرحله‌ای (به‌جای confirm مرورگر): چون بعد از انتشار قابل ویرایش نیست
  const [confirming, setConfirming] = useState(false);

  const limitReached = openCount >= MAX_OPEN;

  function validate(): string | null {
    if (limitReached) return `حداکثر ${MAX_OPEN} تحلیل باز همزمان مجاز است.`;
    if (symbol.trim().length < 2) return "نماد یا دارایی را وارد کنید.";
    if (summary.trim().length < 20) return "خلاصه‌ی تحلیل حداقل ۲۰ نویسه باشد.";
    return validateLevels(
      direction,
      Number(entry),
      Number(target),
      Number(stopLoss),
    );
  }

  function handleFirstClick() {
    const err = validate();
    setError(err);
    if (!err) setConfirming(true);
  }

  function handleConfirm() {
    onPublish({
      symbol: symbol.trim(),
      market,
      direction,
      entry: Number(entry),
      target: Number(target),
      stopLoss: Number(stopLoss),
      summary: summary.trim(),
      hours,
    });
    setSymbol("");
    setEntry("");
    setTarget("");
    setStopLoss("");
    setSummary("");
    setConfirming(false);
    setError(null);
  }

  return (
    <section className="surface rounded-2xl p-4">
      <h2 className="text-lg font-bold text-ink">ثبت تحلیل جدید</h2>
      <p className="mt-1 text-sm leading-6 text-silver">
        بعد از انتشار، تحلیل قابل ویرایش و حذف نیست و نتیجه‌ی آن را سیستم تعیین
        می‌کند.
      </p>

      <div className="mt-4 space-y-4">
        <label className="block text-sm text-ink">
          نماد / دارایی
          <input
            className={field}
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            placeholder="مثلا فولاد یا BTC/USDT"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-ink">
            بازار
            <select
              className={field}
              value={market}
              onChange={(e) => setMarket(e.target.value as Market)}
            >
              {(Object.keys(MARKET_LABEL) as Market[]).map((m) => (
                <option key={m} value={m}>
                  {MARKET_LABEL[m]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm text-ink">
            مهلت اعتبار
            <select
              className={field}
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
            >
              {TIMEFRAMES.map((t) => (
                <option key={t.hours} value={t.hours}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div>
          <span className="text-sm text-ink">جهت معامله</span>
          <div
            className="mt-1 grid grid-cols-2 gap-2"
            role="radiogroup"
            aria-label="جهت معامله"
          >
            {(["buy", "sell"] as Direction[]).map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={direction === d}
                onClick={() => setDirection(d)}
                className={`h-11 rounded-xl border text-sm font-bold active:scale-95 ${
                  direction === d
                    ? d === "buy"
                      ? "border-win bg-win/15 text-win"
                      : "border-loss bg-loss/15 text-loss"
                    : "border-line/10 bg-tile text-silver"
                }`}
              >
                {d === "buy" ? "خرید" : "فروش"}
              </button>
            ))}
          </div>
        </div>

        {/* سه قیمت در یک ردیف تا صفحه کوتاه بماند */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "ورود", v: entry, set: setEntry },
            { label: "هدف", v: target, set: setTarget },
            { label: "حد ضرر", v: stopLoss, set: setStopLoss },
          ].map((f) => (
            <label key={f.label} className="block text-sm text-ink">
              {f.label}
              <input
                className={`${field} text-center`}
                dir="ltr"
                inputMode="decimal"
                value={f.v}
                onChange={(e) => f.set(e.target.value.replace(/[^0-9.]/g, ""))}
              />
            </label>
          ))}
        </div>

        <label className="block text-sm text-ink">
          خلاصه‌ی تحلیل (برای همه نمایش داده می‌شود)
          <textarea
            className={`${field} h-28 py-2 leading-7`}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-loss">
          {error}
        </p>
      )}
      {limitReached && !error && (
        <p className="mt-3 text-sm text-silver">
          به سقف {MAX_OPEN} تحلیل باز رسیده‌اید. تا بسته شدن یکی از آن‌ها صبر
          کنید.
        </p>
      )}

      <div className="mt-4">
        {!confirming ? (
          <button
            type="button"
            onClick={handleFirstClick}
            disabled={limitReached}
            className="h-12 w-full rounded-xl bg-accent text-base font-bold text-onaccent active:scale-[0.98] disabled:opacity-40"
          >
            بررسی و انتشار
          </button>
        ) : (
          <div className="rounded-xl bg-tile p-3">
            <p className="text-sm leading-6 text-ink">
              بعد از انتشار دیگر نمی‌توانید تحلیل را تغییر دهید. مطمئن هستید؟
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleConfirm}
                className="h-11 rounded-xl bg-accent text-sm font-bold text-onaccent active:scale-95"
              >
                انتشار نهایی
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="h-11 rounded-xl border border-line/15 text-sm text-ink active:scale-95"
              >
                بازگشت
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
