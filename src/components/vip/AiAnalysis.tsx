"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  FileText,
  Sparkles,
} from "lucide-react";
import { analyzeReport, type Analysis } from "./analysis";
import type { Report } from "./resultStore";

// فهرست یک بخش از تحلیل
function Group({
  title,
  items,
  icon: Icon,
  color,
}: {
  title: string;
  items: string[];
  icon: typeof Sparkles;
  color: string;
}) {
  if (!items.length) return null;

  return (
    <div className="py-3">
      <h3 className="text-xs font-extrabold">{title}</h3>
      <ul className="mt-2 space-y-2">
        {items.map((text) => (
          <li
            key={text}
            className="flex items-start gap-2 text-[11.5px] leading-5"
          >
            <Icon size={15} className={`mt-0.5 shrink-0 ${color}`} />
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AiAnalysis({ report }: { report: Report }) {
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">(
    "idle",
  );
  const [result, setResult] = useState<Analysis | null>(null);

  const run = async () => {
    setStatus("loading");
    try {
      setResult(await analyzeReport(report));
      setStatus("done");
    } catch {
      setStatus("error");
    }
  };

  // دکمه‌ی شروع (و تلاش دوباره)
  if (status === "idle" || status === "error") {
    return (
      <div className="mt-3">
        <button
          type="button"
          onClick={run}
          className="flex w-full items-center gap-3 rounded-3xl bg-slate-900 p-3.5 text-right text-white ring-1 ring-amber-400/40 transition active:scale-[0.98]"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-amber-400/15 text-amber-300">
            <Sparkles size={20} />
          </span>
          <span className="flex-1">
            <span className="block text-[13px] font-black">
              بررسی با هوش مصنوعی پیشرفته
            </span>
            <span className="block text-[10.5px] text-white/65">
              جمع‌بندی و تحلیل نتایج این گزارش
            </span>
          </span>
          <ChevronLeft size={18} className="text-amber-300" />
        </button>
        {status === "error" && (
          <p
            role="alert"
            className="mt-2 text-center text-[11px] font-bold text-red-500"
          >
            تحلیل انجام نشد. دوباره تلاش کنید.
          </p>
        )}
      </div>
    );
  }

  return (
    <section
      className="surface mt-3 overflow-hidden rounded-3xl"
      aria-live="polite"
    >
      {/* سربرگ اداری */}
      <div className="flex items-center gap-3 border-b-2 border-amber-400 bg-slate-900 p-4 text-white">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-amber-400/60 text-amber-300">
          <FileText size={18} />
        </span>
        <div>
          <h2 className="text-sm font-black">گزارش تحلیلی</h2>
          <p className="text-[10px] text-white/60">
            {new Date(report.createdAt).toLocaleDateString("fa-IR")}
          </p>
        </div>
      </div>

      {status === "loading" || !result ? (
        <div className="p-6 text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-amber-400/20 border-t-amber-400 motion-reduce:animate-none" />
          <p className="mt-4 text-sm font-extrabold">در حال تحلیل</p>
          <p className="mt-1 text-[11px] text-silver">
            لطفاً چند لحظه منتظر بمانید.
          </p>
          {/* خطوط جایگزین تا رسیدن متن */}
          <div className="mt-5 animate-pulse space-y-2 motion-reduce:animate-none">
            <div className="h-2.5 rounded-full bg-silver/20" />
            <div className="mr-auto h-2.5 w-4/5 rounded-full bg-silver/20" />
            <div className="mr-auto h-2.5 w-3/5 rounded-full bg-silver/20" />
          </div>
        </div>
      ) : (
        <div className="px-4 pb-4">
          <div className="mt-4 rounded-2xl border-r-4 border-amber-400 bg-amber-400/10 p-3">
            <h3 className="text-xs font-extrabold">جمع‌بندی</h3>
            <p className="mt-1 text-[11.5px] leading-6">{result.summary}</p>
          </div>

          <div className="divide-y divide-silver/15">
            <Group
              title="موارد نیازمند توجه"
              items={result.risks}
              icon={AlertTriangle}
              color="text-red-500"
            />
            <Group
              title="نکات مثبت"
              items={result.positives}
              icon={CheckCircle2}
              color="text-emerald-600"
            />
            <Group
              title="پیشنهادها"
              items={result.suggestions}
              icon={ChevronLeft}
              color="text-accent"
            />
          </div>

          <p className="border-t border-silver/15 pt-3 text-center text-[10px] leading-5 text-silver">
            این تحلیل جنبه‌ی راهنما دارد و جایگزین نظر کارشناس یا تصمیم رسمی
            اعتباری نیست.
          </p>
        </div>
      )}
    </section>
  );
}
