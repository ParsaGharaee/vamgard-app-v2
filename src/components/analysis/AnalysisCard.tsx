import type { Analysis, Analyst } from "@/src/components/analysis/analysis";
import { riskReward } from "@/src/components/analysis/stats";
import {
  MARKET_LABEL,
  STATUS_LABEL,
  fa,
  timeAgo,
} from "@/src/components/analysis/format";

interface Props {
  analysis: Analysis;
  analyst: Analyst;
  unlocked: boolean; // آیا بیننده اجازه‌ی دیدن جزئیات را دارد؟
  nowMs: number;
  onSubscribe?: () => void;
  footer?: React.ReactNode; // برای افزودن دکمه‌ها در صفحه‌ی ناشر
  hideAuthor?: boolean;
}

const STATUS_STYLE: Record<Analysis["status"], string> = {
  open: "bg-accent/15 text-accent",
  hit_target: "bg-win/15 text-win",
  hit_stop: "bg-loss/15 text-loss",
  expired: "bg-tile text-silver",
};

function Level({
  label,
  value,
  tone = "text-ink",
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="rounded-xl bg-tile px-3 py-2">
      <dt className="text-[11px] text-silver">{label}</dt>
      <dd className={`mt-0.5 text-sm font-bold ${tone}`} dir="ltr">
        {value}
      </dd>
    </div>
  );
}

/** کارت تحلیل در فید (موبایل) */
export default function AnalysisCard({
  analysis: a,
  analyst,
  unlocked,
  nowMs,
  onSubscribe,
  footer,
  hideAuthor,
}: Props) {
  // جزئیات وقتی دیده می‌شود که مشترک باشد یا تحلیل بسته شده باشد
  const showDetails = unlocked || a.status !== "open";
  const buy = a.direction === "buy";

  return (
    <article className="surface rounded-2xl p-4">
      <header className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="truncate text-base font-bold text-ink" dir="auto">
            {a.symbol}
          </h3>
          <span
            className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${buy ? "bg-win/15 text-win" : "bg-loss/15 text-loss"}`}
          >
            {buy ? "خرید" : "فروش"}
          </span>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[a.status]}`}
        >
          {STATUS_LABEL[a.status]}
        </span>
      </header>

      <p className="mt-1 text-xs text-silver">
        {!hideAuthor && `${analyst.name} · `}
        {MARKET_LABEL[a.market]} · {timeAgo(a.createdAt, nowMs)}
      </p>

      <p className="mt-3 text-sm leading-7 text-ink/90">{a.summary}</p>

      {showDetails ? (
        <dl className="mt-3 grid grid-cols-2 gap-2">
          <Level label="ورود" value={fa(a.entry, 4)} />
          <Level label="ریسک به ریوارد" value={fa(riskReward(a), 1)} />
          <Level label="هدف" value={fa(a.target, 4)} tone="text-win" />
          <Level label="حد ضرر" value={fa(a.stopLoss, 4)} tone="text-loss" />
        </dl>
      ) : (
        // ⚠️ اعداد واقعی اصلا در DOM قرار نمی‌گیرند. در نسخه‌ی واقعی هم
        // سرور نباید جزئیات را برای غیرمشترک‌ها ارسال کند (بلور CSS کافی نیست).
        <div className="mt-3 rounded-xl border border-dashed border-line/25 bg-tile p-3">
          <p className="text-sm leading-6 text-silver">
            ورود، هدف و حد ضرر برای مشترک‌ها همان لحظه باز می‌شود؛ برای بقیه بعد
            از بسته شدن تحلیل.
          </p>
          {onSubscribe && (
            <button
              onClick={onSubscribe}
              className="mt-2 h-10 w-full rounded-xl bg-accent text-sm font-bold text-onaccent active:scale-[0.98]"
            >
              مشاهده با اشتراک
            </button>
          )}
        </div>
      )}

      <p className="mt-3 text-[11px] text-silver/70">
        تحلیل نظر شخصی تحلیلگر است و توصیه‌ی مالی نیست.
      </p>
      {footer}
    </article>
  );
}
