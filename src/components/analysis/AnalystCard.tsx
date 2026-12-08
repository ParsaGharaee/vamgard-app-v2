import type { Analyst, AnalystStats } from "@/src/components/analysis/analysis";
import { MIN_CLOSED_FOR_RANKING } from "@/src/components/analysis/stats";
import { MARKET_LABEL, fa, faPercent } from "@/src/components/analysis/format";
import TrackStrip from "./TrackStrip";

interface Props {
  analyst: Analyst;
  stats: AnalystStats;
  rank?: number; // رتبه (فقط اگر شرایط جدول برترین‌ها را داشته باشد)
  isFollowing: boolean;
  isSubscribed: boolean;
  onToggleFollow: () => void;
  onToggleSubscribe: () => void;
}

/** کارت تحلیلگر (طراحی موبایل: تک‌ستون، دکمه‌های بزرگ برای لمس) */
export default function AnalystCard({
  analyst,
  stats,
  rank,
  isFollowing,
  isSubscribed,
  onToggleFollow,
  onToggleSubscribe,
}: Props) {
  const qualified = stats.closed >= MIN_CLOSED_FOR_RANKING;

  return (
    <article className="surface rounded-2xl p-4">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {/* آواتار ساده با حرف اول نام */}
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-tile text-base font-bold text-accent">
            {analyst.name.charAt(0)}
          </div>
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 text-base font-bold text-ink">
              <span className="truncate">{analyst.name}</span>
              {analyst.verified && (
                <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-medium text-accent">
                  تأییدشده
                </span>
              )}
            </h3>
            <p className="text-xs text-silver">
              {rank ? `رتبه ${fa(rank, 0)} · ` : ""}
              {analyst.markets.map((m) => MARKET_LABEL[m]).join("، ")}
            </p>
          </div>
        </div>
        <button
          onClick={onToggleFollow}
          className={`h-9 shrink-0 rounded-xl px-3 text-sm font-medium active:scale-95 ${
            isFollowing
              ? "bg-tile text-ink"
              : "border border-accent text-accent"
          }`}
        >
          {isFollowing ? "دنبال می‌کنید" : "دنبال کردن"}
        </button>
      </header>

      <p className="mt-3 text-sm leading-7 text-silver">{analyst.bio}</p>

      {/* هم درصد و هم تعداد کل نمایش داده می‌شود تا «۴ از ۴» گمراه‌کننده نباشد */}
      <div className="mt-3 rounded-xl bg-tile p-3">
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-bold text-ink">
            {faPercent(stats.winRate)}
          </span>
          <span className="text-xs text-silver">
            {fa(stats.wins, 0)} موفق از {fa(stats.closed, 0)} تحلیل بسته‌شده
          </span>
        </div>
        <div className="mt-2">
          <TrackStrip results={stats.recent} />
        </div>
        <p className="mt-2 text-xs text-silver">
          میانگین ریسک به ریوارد {fa(stats.avgRR, 1)}
          {!qualified &&
            ` · کمتر از ${fa(MIN_CLOSED_FOR_RANKING, 0)} تحلیل بسته‌شده؛ بدون رتبه`}
        </p>
      </div>

      <footer className="mt-3">
        <p className="text-xs text-silver">تعهد انتشار: {analyst.commitment}</p>
        {analyst.monthlyPrice > 0 ? (
          <button
            onClick={onToggleSubscribe}
            className={`mt-2 h-11 w-full rounded-xl text-sm font-bold active:scale-[0.98] ${
              isSubscribed ? "bg-tile text-ink" : "bg-accent text-onaccent"
            }`}
          >
            {isSubscribed
              ? "اشتراک فعال است (لغو)"
              : `اشتراک ماهانه ${fa(analyst.monthlyPrice, 0)} تومان`}
          </button>
        ) : (
          <p className="mt-2 text-xs text-silver">
            این تحلیلگر اشتراک پولی ندارد.
          </p>
        )}
      </footer>
    </article>
  );
}
