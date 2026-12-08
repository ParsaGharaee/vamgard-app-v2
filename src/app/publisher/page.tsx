"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ME_ANALYST_ID } from "@/src/components/analysis/mock-data";
import { computeStats } from "@/src/components/analysis/stats";
import { resolveByPrice } from "@/src/components/analysis/resolve";
import { fa, faPercent } from "@/src/components/analysis/format";
import PublishForm from "@/src/components/analysis/PublishForm";
import AnalysisCard from "@/src/components/analysis/AnalysisCard";
import TrackStrip from "@/src/components/analysis/TrackStrip";
import { useDB } from "@/src/components/analysis/store";

/** صفحه‌ی ناشر (تحلیلگر): ثبت تحلیل، آمار، تنظیم اشتراک (مسیر /publisher) */
export default function PublisherPage() {
  const { db, ready, update, reset } = useDB();
  // قیمت آزمایشی هر تحلیل برای شبیه‌سازی تعیین نتیجه (فقط در نسخه‌ی نمونه)
  const [testPrice, setTestPrice] = useState<Record<string, string>>({});

  const me = db.analysts.find((a) => a.id === ME_ANALYST_ID)!;
  const stats = useMemo(
    () => computeStats(db.analyses, ME_ANALYST_ID),
    [db.analyses],
  );
  const mine = useMemo(
    () =>
      db.analyses
        .filter((a) => a.analystId === ME_ANALYST_ID)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [db.analyses],
  );

  // درآمد تقریبی: تعداد مشترک‌ها در این نمونه فقط یک مقدار نمایشی است
  const subscribers = db.subscriptions.includes(ME_ANALYST_ID) ? 1 : 0;

  if (!ready)
    return (
      <main className="mx-auto max-w-5xl p-6 text-[#18222D]/50">
        در حال بارگذاری…
      </main>
    );

  const nowMs = Date.now();

  /** انتشار تحلیل جدید؛ زمان ثبت همین لحظه قفل می‌شود */
  function publish(
    data: Parameters<React.ComponentProps<typeof PublishForm>["onPublish"]>[0],
  ) {
    const { hours, ...rest } = data;
    const now = Date.now();
    update((prev) => ({
      ...prev,
      analyses: [
        ...prev.analyses,
        {
          ...rest,
          id: `${ME_ANALYST_ID}-${now}`,
          analystId: ME_ANALYST_ID,
          status: "open",
          createdAt: new Date(now).toISOString(),
          expiresAt: new Date(now + hours * 3600000).toISOString(),
        },
      ],
    }));
  }

  /** بررسی نتیجه با یک قیمت آزمایشی (در نسخه‌ی واقعی سرور این کار را می‌کند) */
  function simulate(id: string) {
    const price = Number(testPrice[id]);
    if (!Number.isFinite(price) || price <= 0) return;
    update((prev) => ({
      ...prev,
      analyses: prev.analyses.map((a) => {
        if (a.id !== id) return a;
        const status = resolveByPrice(a, price, Date.now());
        return status === "open"
          ? a
          : { ...a, status, closedAt: new Date().toISOString() };
      }),
    }));
  }

  function savePlan(patch: Partial<typeof me>) {
    update((prev) => ({
      ...prev,
      analysts: prev.analysts.map((a) =>
        a.id === ME_ANALYST_ID ? { ...a, ...patch } : a,
      ),
    }));
  }

  const input =
    "mt-1 w-full rounded-lg border border-[#18222D]/20 bg-white px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand";

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">پنل تحلیلگر</h1>
          <p className="mt-1 text-sm text-[#18222D]/60">
            تحلیل ثبت کنید، سابقه بسازید و برای مخاطبتان اشتراک تعریف کنید.
          </p>
        </div>
        <Link
          href="/analysis"
          className="rounded-lg border border-brand px-4 py-2 text-sm font-bold text-brand hover:bg-brand/5"
        >
          دیدن صفحه‌ی بیننده
        </Link>
      </header>

      {/* خلاصه‌ی آمار */}
      <section className="mt-6 grid gap-4 sm:grid-cols-4" aria-label="آمار من">
        {[
          {
            l: "درصد موفقیت",
            v: stats.closed ? faPercent(stats.winRate) : "—",
          },
          { l: "تحلیل بسته‌شده", v: fa(stats.closed, 0) },
          { l: "تحلیل باز", v: fa(stats.openCount, 0) },
          { l: "مشترک‌ها", v: fa(subscribers, 0) },
        ].map((s) => (
          <div
            key={s.l}
            className="rounded-xl border border-[#18222D]/10 bg-white p-4"
          >
            <p className="text-xs text-[#18222D]/50">{s.l}</p>
            <p className="mt-1 text-2xl font-bold">{s.v}</p>
          </div>
        ))}
        <div className="rounded-xl border border-[#18222D]/10 bg-white p-4 sm:col-span-4">
          <p className="mb-2 text-xs text-[#18222D]/50">نوار سابقه‌ی من</p>
          <TrackStrip results={stats.recent} />
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <PublishForm openCount={stats.openCount} onPublish={publish} />

        {/* تنظیمات اشتراک و تعهد انتشار */}
        <section className="rounded-xl border border-[#18222D]/10 bg-white p-4 sm:p-5">
          <h2 className="text-lg font-bold">اشتراک و تعهد انتشار</h2>
          <label className="mt-4 block text-sm">
            قیمت اشتراک ماهانه (تومان؛ صفر یعنی بدون اشتراک)
            <input
              className={input}
              dir="ltr"
              inputMode="numeric"
              value={me.monthlyPrice}
              onChange={(e) =>
                savePlan({
                  monthlyPrice: Number(e.target.value.replace(/\D/g, "")) || 0,
                })
              }
            />
          </label>
          <label className="mt-4 block text-sm">
            تعهد انتشار
            <input
              className={input}
              value={me.commitment}
              onChange={(e) => savePlan({ commitment: e.target.value })}
              placeholder="مثلا هر روز ساعت ۱۶ و ۱۷"
            />
          </label>
          <p className="mt-3 text-xs leading-6 text-[#18222D]/50">
            اگر چند بار به تعهد انتشار عمل نکنید، به مشترک‌ها اطلاع داده می‌شود
            و بخشی از مبلغ بازپرداخت می‌شود. (این قانون در نسخه‌ی واقعی سمت سرور
            اعمال می‌شود.)
          </p>
        </section>
      </div>

      {/* تحلیل‌های من */}
      <section className="mt-8" aria-label="تحلیل‌های من">
        <h2 className="text-lg font-bold">تحلیل‌های من</h2>
        <div className="mt-4 space-y-4">
          {mine.length === 0 && (
            <p className="rounded-xl border border-dashed border-[#18222D]/20 p-8 text-center text-sm text-[#18222D]/60">
              هنوز تحلیلی ثبت نکرده‌اید. از فرم بالا اولین تحلیل را منتشر کنید.
            </p>
          )}
          {mine.map((a) => (
            <AnalysisCard
              key={a.id}
              analysis={a}
              analyst={me}
              unlocked
              hideAuthor
              nowMs={nowMs}
              footer={
                a.status === "open" && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-dashed border-[#18222D]/20 pt-3">
                    <span className="text-xs text-[#18222D]/50">
                      آزمایش (فقط نسخه‌ی نمونه): قیمت فعلی
                    </span>
                    <input
                      dir="ltr"
                      inputMode="decimal"
                      aria-label="قیمت آزمایشی"
                      className="w-28 rounded-lg border border-[#18222D]/20 px-2 py-1 text-sm"
                      value={testPrice[a.id] ?? ""}
                      onChange={(e) =>
                        setTestPrice((p) => ({
                          ...p,
                          [a.id]: e.target.value.replace(/[^0-9.]/g, ""),
                        }))
                      }
                    />
                    <button
                      onClick={() => simulate(a.id)}
                      className="rounded-lg border border-[#18222D]/20 px-3 py-1 text-sm hover:bg-surface"
                    >
                      بررسی نتیجه
                    </button>
                  </div>
                )
              }
            />
          ))}
        </div>
        <button
          onClick={reset}
          className="mt-6 text-xs text-[#18222D]/40 underline"
        >
          بازگرداندن داده‌ی نمونه
        </button>
      </section>
    </main>
  );
}
