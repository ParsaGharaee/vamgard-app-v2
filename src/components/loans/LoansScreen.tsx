"use client";
import { useEffect, useMemo, useState } from "react";

import { LoanCard } from "./LoanCard";
import { loanCategories, loans as staticLoans, type Loan } from "./data";
import { ScreenProps } from "@/src/types/navigation";
import { TitleBar } from "../layout/TitleBar";
import { brandGradient } from "@/src/lib/styles";
import Image from "next/image";
import { fetchAllSiteLoans } from "@/src/lib/loans/api";
import { fa } from "@/src/lib/format";

export function LoansScreen({ go }: ScreenProps) {
  const [cat, setCat] = useState("همه");
  const [sent, setSent] = useState<string[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiNote, setApiNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const mapped = await fetchAllSiteLoans();
        if (cancelled) return;
        if (mapped.length > 0) {
          setLoans(mapped);
          setApiNote(null);
        } else {
          setLoans(staticLoans);
          setApiNote("فهرست خالی برگشت — نمایش نسخه آفلاین.");
        }
      } catch {
        if (!cancelled) {
          setLoans(staticLoans);
          setApiNote("فهرست آفلاین — اتصال به vamgard.org برقرار نشد.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const fromData = Array.from(new Set(loans.map((l) => l.cat).filter(Boolean)));
    const merged = ["همه", ...loanCategories.filter((c) => c !== "همه"), ...fromData];
    return Array.from(new Set(merged));
  }, [loans]);

  const shown = loans.filter((l) => cat === "همه" || l.cat === cat);

  return (
    <>
      <TitleBar title="وام‌ها" go={go} />
      <div
        className={`mx-4 mt-5 flex items-center justify-between rounded-3xl ${brandGradient} p-5 shadow-lg shadow-brand/30`}
      >
        <div className="text-right">
          <div className="text-xl font-extrabold leading-8">وام مناسبت را پیدا کن</div>
          <p className="mt-1 text-xs text-white/85">
            {loading
              ? "در حال دریافت فهرست وام‌ها از وام‌گرد..."
              : `${fa(loans.length)} وام فعال از دیتای سایت وام‌گرد`}
          </p>
        </div>
        <Image
          src="/icons/loan-icon.png"
          alt=""
          width={100}
          height={100}
          unoptimized
          priority
          className="h-[100px] w-[100px] shrink-0"
        />
      </div>

      {apiNote && (
        <p className="mx-4 mt-2 text-center text-[10px] text-silver">{apiNote}</p>
      )}

      <div className="mt-4 flex gap-2 overflow-x-auto px-4 pb-3.5 no-scrollbar">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${
              cat === c ? "bg-brand text-white" : "surface text-silver"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mx-4 mt-4 space-y-3">
        {loading && shown.length === 0 && (
          <div className="surface rounded-2xl p-6 text-center text-xs text-silver">
            در حال بارگذاری وام‌ها...
          </div>
        )}
        {!loading && shown.length === 0 && (
          <div className="surface rounded-2xl p-6 text-center text-xs text-silver">
            وامی در این دسته پیدا نشد.
          </div>
        )}
        {shown.map((l) => (
          <LoanCard
            key={l.id || l.t}
            loan={l}
            requested={sent.includes(l.id)}
            onRequest={() => setSent((s) => (s.includes(l.id) ? s : [...s, l.id]))}
          />
        ))}
      </div>
    </>
  );
}
