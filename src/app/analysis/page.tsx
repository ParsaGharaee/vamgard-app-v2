"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Market } from "@/src/components/analysis/analysis";
import { useDB } from "@/src/components/analysis/store";
import { ME_ANALYST_ID } from "@/src/components/analysis/mock-data";
import {
  MIN_CLOSED_FOR_RANKING,
  computeStats,
} from "@/src/components/analysis/stats";
import { MARKET_LABEL } from "@/src/components/analysis/format";
import AnalystCard from "@/src/components/analysis/AnalystCard";
import AnalysisCard from "@/src/components/analysis/AnalysisCard";

type Tab = "all" | "followed";

/** صفحه‌ی بیننده: کشف تحلیلگرها + فید تحلیل‌ها (مسیر /analysis) */
export default function AnalysisPage() {
  const { db, ready, update } = useDB();
  const [tab, setTab] = useState<Tab>("all");
  const [market, setMarket] = useState<Market | "all">("all");

  // آمار هر تحلیلگر یک بار محاسبه می‌شود
  const statsById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeStats>>();
    db.analysts.forEach((an) =>
      map.set(an.id, computeStats(db.analyses, an.id)),
    );
    return map;
  }, [db]);

  // رتبه‌بندی: فقط تحلیلگرانی که حداقل تعداد تحلیل بسته‌شده را دارند، بر اساس امتیاز ویلسون
  const ranked = useMemo(() => {
    const list = db.analysts
      .filter((an) => an.id !== ME_ANALYST_ID)
      .map((an) => ({ an, st: statsById.get(an.id)! }));
    const qualified = list
      .filter((x) => x.st.closed >= MIN_CLOSED_FOR_RANKING)
      .sort((a, b) => b.st.wilson - a.st.wilson);
    const rest = list.filter((x) => x.st.closed < MIN_CLOSED_FOR_RANKING);
    return [
      ...qualified.map((x, i) => ({
        ...x,
        rank: (i + 1) as number | undefined,
      })),
      ...rest.map((x) => ({ ...x, rank: undefined })),
    ];
  }, [db.analysts, statsById]);

  // فید: جدیدترین‌ها اول، با فیلتر تب و بازار
  const feed = useMemo(() => {
    return (
      [...db.analyses]
        .filter((a) =>
          tab === "followed" ? db.follows.includes(a.analystId) : true,
        )
        .filter((a) => (market === "all" ? true : a.market === market))
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
        // تحلیل‌های بسته‌شده‌ی نمونه‌ی قدیمی را از فید بیرون می‌گذاریم؛ فقط ۳۰ مورد اول
        .slice(0, 30)
    );
  }, [db, tab, market]);

  const toggle = (key: "follows" | "subscriptions", id: string) =>
    update((prev) => ({
      ...prev,
      [key]: prev[key].includes(id)
        ? prev[key].filter((x) => x !== id)
        : [...prev[key], id],
    }));

  if (!ready)
    return (
      <main className="mx-auto max-w-6xl p-6 text-[#18222D]/50">
        در حال بارگذاری…
      </main>
    );

  const nowMs = Date.now();

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">تحلیل بازار</h1>
          <p className="mt-1 text-sm text-[#18222D]/60">
            آمار هر تحلیلگر را سیستم از روی قیمت واقعی محاسبه می‌کند؛ نه خود
            تحلیلگر.
          </p>
        </div>
        <Link
          href="/publisher"
          className="rounded-lg border border-brand px-4 py-2 text-sm font-bold text-brand hover:bg-brand/5"
        >
          تحلیلگر هستید؟ ثبت تحلیل
        </Link>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* ستون فید */}
        <section aria-label="فید تحلیل‌ها">
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "followed"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                aria-pressed={tab === t}
                className={`rounded-lg px-4 py-1.5 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand ${
                  tab === t
                    ? "bg-[#18222D] text-white"
                    : "bg-white text-[#18222D]/70 border border-[#18222D]/10"
                }`}
              >
                {t === "all" ? "همه" : "دنبال‌شده‌ها"}
              </button>
            ))}
            <select
              aria-label="فیلتر بازار"
              value={market}
              onChange={(e) => setMarket(e.target.value as Market | "all")}
              className="ms-auto rounded-lg border border-[#18222D]/10 bg-white px-3 py-1.5 text-sm"
            >
              <option value="all">همه‌ی بازارها</option>
              {(Object.keys(MARKET_LABEL) as Market[]).map((m) => (
                <option key={m} value={m}>
                  {MARKET_LABEL[m]}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 space-y-4">
            {feed.length === 0 && (
              <p className="rounded-xl border border-dashed border-[#18222D]/20 p-8 text-center text-sm text-[#18222D]/60">
                {tab === "followed"
                  ? "هنوز تحلیلگری را دنبال نمی‌کنید. از ستون کناری چند تحلیلگر را دنبال کنید."
                  : "تحلیلی برای این فیلتر پیدا نشد."}
              </p>
            )}
            {feed.map((a) => {
              const analyst = db.analysts.find((x) => x.id === a.analystId)!;
              return (
                <AnalysisCard
                  key={a.id}
                  analysis={a}
                  analyst={analyst}
                  nowMs={nowMs}
                  unlocked={
                    db.subscriptions.includes(a.analystId) ||
                    a.analystId === ME_ANALYST_ID
                  }
                  onSubscribe={
                    analyst.monthlyPrice > 0
                      ? () => toggle("subscriptions", a.analystId)
                      : undefined
                  }
                />
              );
            })}
          </div>
        </section>

        {/* ستون تحلیلگرها */}
        <aside aria-label="تحلیلگرها" className="space-y-4">
          <h2 className="text-lg font-bold">تحلیلگرها</h2>
          {ranked.map(({ an, st, rank }) => (
            <AnalystCard
              key={an.id}
              analyst={an}
              stats={st}
              rank={rank}
              isFollowing={db.follows.includes(an.id)}
              isSubscribed={db.subscriptions.includes(an.id)}
              onToggleFollow={() => toggle("follows", an.id)}
              // ⚠️ اینجا باید به درگاه پرداخت وصل شود؛ فعلا فقط حالت را عوض می‌کند
              onToggleSubscribe={() => toggle("subscriptions", an.id)}
            />
          ))}
        </aside>
      </div>
    </main>
  );
}
