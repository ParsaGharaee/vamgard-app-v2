"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { TrendingUp, TrendingDown, X, Calculator } from "lucide-react";
import { fa, toEnDigits } from "@/src/lib/format";
import type { MarketItem } from "@/src/lib/market/mock-data";
import { MarketAssetIcon } from "./MarketAssetIcon";

type Timeframe = "24h" | "7d" | "1m" | "1y";

const TIMEFRAMES: {
  id: Timeframe;
  label: string;
  factor: number;
  xLabels: string[];
}[] = [
  { id: "24h", label: "۲۴ ساعته", factor: 0.015, xLabels: ["۹:۰۰", "۱۳:۰۰", "۱۷:۰۰", "اکنون"] },
  { id: "7d", label: "۷ روزه", factor: 0.04, xLabels: ["۶ روز قبل", "۴ روز قبل", "۲ روز قبل", "امروز"] },
  { id: "1m", label: "۱ ماهه", factor: 0.09, xLabels: ["هفته ۱", "هفته ۲", "هفته ۳", "امروز"] },
  { id: "1y", label: "۱ ساله", factor: 0.28, xLabels: ["پارسال", "۶ ماه قبل", "۳ ماه قبل", "امروز"] },
];

const formatPrice = (n: number) => fa(Math.round(n).toLocaleString("en-US"));

/** نمایش فشرده اعداد بزرگ روی محور عمودی نمودار */
function formatAxisPrice(n: number) {
  if (n >= 1_000_000) return `${fa((n / 1_000_000).toFixed(1))}M`;
  if (n >= 100_000) return `${fa(Math.round(n / 1_000))}K`;
  return formatPrice(n);
}

function buildSmoothPath(coords: { x: number; y: number }[]) {
  if (coords.length === 0) return "";
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const midX = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${midX} ${p0.y.toFixed(1)}, ${midX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function buildSeries(item: MarketItem, tf: Timeframe): number[] {
  const meta = TIMEFRAMES.find((t) => t.id === tf) ?? TIMEFRAMES[0];
  const base = item.history;
  const lastRaw = base[base.length - 1] || 100;
  const minRaw = Math.min(...base);
  const maxRaw = Math.max(...base);
  const span = maxRaw - minRaw || 1;

  return base.map((val, idx) => {
    if (idx === base.length - 1) return item.price;
    const normalized = (val - lastRaw) / span;
    return Math.round(item.price * (1 + normalized * meta.factor));
  });
}

function DetailAreaChart({
  series,
  positive,
  xLabels,
  unit,
}: {
  series: number[];
  positive: boolean;
  xLabels: string[];
  unit: string;
}) {
  const gradId = useId();
  const [activeIdx, setActiveIdx] = useState<number>(series.length - 1);

  useEffect(() => {
    setActiveIdx(series.length - 1);
  }, [series.length]);

  const w = 310;
  const h = 155;
  const padLeft = 46; // فضای اعداد محور عمودی
  const padRight = 10;
  const padTop = 18;
  const padBottom = 14;

  const min = Math.min(...series);
  const max = Math.max(...series);
  const mid = (min + max) / 2;
  const range = max - min || 1;
  const strokeColor = positive ? "#22c55e" : "#ef4444";

  const coords = series.map((val, i) => {
    const x =
      padLeft + (i / Math.max(1, series.length - 1)) * (w - padLeft - padRight);
    const y = h - padBottom - ((val - min) / range) * (h - padTop - padBottom);
    return { x, y, val };
  });

  const linePath = buildSmoothPath(coords);
  const last = coords[coords.length - 1];
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${last.x.toFixed(1)} ${h - padBottom} L ${coords[0].x.toFixed(1)} ${h - padBottom} Z`
      : "";

  const activePoint = coords[Math.min(activeIdx, coords.length - 1)] ?? coords[0];
  const yTicks = [
    { val: max, y: padTop },
    { val: mid, y: (padTop + (h - padBottom)) / 2 },
    { val: min, y: h - padBottom },
  ];

  return (
    <div className="rounded-2xl border border-line/10 bg-tile/30 p-3.5">
      {/* هدر عدد نقطه انتخابی */}
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="text-[11px] text-silver">نقطه انتخابی (لمس کنید)</span>
        <span className="rounded-lg bg-card px-2.5 py-1 font-black tabular-nums text-ink shadow-xs">
          {formatPrice(activePoint.val)}{" "}
          <span className="text-[10px] font-bold text-silver">{unit}</span>
        </span>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.3" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* خطوط افقی + اعداد محور عمودی */}
        {yTicks.map((t, idx) => (
          <g key={idx}>
            <line
              x1={padLeft}
              x2={w - padRight}
              y1={t.y}
              y2={t.y}
              stroke="currentColor"
              strokeOpacity={0.08}
              strokeDasharray="3 3"
              strokeWidth={1}
            />
            <text
              x={padLeft - 6}
              y={t.y + 3}
              textAnchor="end"
              fontSize="9"
              fontWeight="700"
              fill="currentColor"
              opacity={0.55}
            >
              {formatAxisPrice(t.val)}
            </text>
          </g>
        ))}

        {/* خط عمودی راهنما روی نقطه انتخابی */}
        <line
          x1={activePoint.x}
          x2={activePoint.x}
          y1={padTop}
          y2={h - padBottom}
          stroke={strokeColor}
          strokeOpacity={0.45}
          strokeDasharray="3 3"
          strokeWidth={1.2}
        />

        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* نقاط قابل لمس */}
        {coords.map((c, idx) => {
          const isSelected = idx === activeIdx;
          return (
            <g key={idx} className="cursor-pointer" onClick={() => setActiveIdx(idx)}>
              <circle cx={c.x} cy={c.y} r={13} fill="transparent" />
              {isSelected && (
                <circle cx={c.x} cy={c.y} r={8} fill={strokeColor} fillOpacity={0.2} />
              )}
              <circle
                cx={c.x}
                cy={c.y}
                r={isSelected ? 4.5 : 2.5}
                fill={isSelected ? "#ffffff" : strokeColor}
                stroke={strokeColor}
                strokeWidth={isSelected ? 2.5 : 1}
              />
            </g>
          );
        })}
      </svg>

      {/* برچسب‌های محور افقی (زمان) */}
      <div className="mt-1.5 flex items-center justify-between pr-1 pl-11 text-[10px] font-bold text-silver">
        {xLabels.map((lbl) => (
          <span key={lbl}>{lbl}</span>
        ))}
      </div>
    </div>
  );
}

export function MarketDetailSheet({
  item,
  onClose,
}: {
  item: MarketItem | null;
  onClose: () => void;
}) {
  const [timeframe, setTimeframe] = useState<Timeframe>("7d");
  const [qty, setQty] = useState("1");

  const tfMeta = TIMEFRAMES.find((t) => t.id === timeframe) ?? TIMEFRAMES[1];
  const series = useMemo(
    () => (item ? buildSeries(item, timeframe) : []),
    [item, timeframe],
  );

  if (!item) return null;

  const positive = item.change >= 0;
  const high = Math.max(...series);
  const low = Math.min(...series);
  const prevPrice = Math.round(item.price / (1 + item.change / 100));
  const numericQty = Number(qty) || 0;
  const totalToman = numericQty * item.price;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] max-h-[88vh] overflow-y-auto rounded-t-[30px] border-t border-line/10 bg-card px-5 pb-8 pt-3 shadow-2xl animate-in slide-in-from-bottom-8 duration-200 no-scrollbar"
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line/20" />

        {/* هدر */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-tile/60">
              <MarketAssetIcon id={item.id} fallback={item.symbol} size={28} />
            </div>
            <div className="min-w-0 text-right">
              <h3 className="truncate text-base font-extrabold text-ink">{item.title}</h3>
              <p className="text-[11px] text-silver">{item.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-tile text-ink"
            aria-label="بستن"
          >
            <X size={18} />
          </button>
        </div>

        {/* قیمت فعلی */}
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-tile/40 px-4 py-3">
          <div>
            <div className="text-[10px] text-silver">قیمت لحظه‌ای</div>
            <div className="mt-0.5 text-xl font-black tabular-nums text-ink">
              {formatPrice(item.price)}{" "}
              <span className="text-xs font-bold text-silver">{item.unit}</span>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold ${
              positive
                ? "bg-emerald-500/10 text-emerald-500"
                : "bg-red-500/10 text-red-500"
            }`}
          >
            {positive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {fa(Math.abs(item.change))}٪
          </span>
        </div>

        {/* انتخاب بازه زمانی */}
        <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-2xl border border-line/10 bg-tile/30 p-1">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.id}
              type="button"
              onClick={() => setTimeframe(tf.id)}
              className={`rounded-xl py-1.5 text-[11px] font-extrabold transition-all ${
                timeframe === tf.id
                  ? "bg-brand text-white shadow-sm"
                  : "text-silver hover:text-ink"
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>

        {/* نمودار کامل */}
        <div className="mt-3">
          <DetailAreaChart
            series={series}
            positive={positive}
            xLabels={tfMeta.xLabels}
            unit={item.unit}
          />
        </div>

        {/* خلاصه کمترین / بیشترین / قیمت قبل */}
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl border border-line/10 bg-tile/30 p-2.5">
            <div className="text-[10px] text-silver">بیشترین</div>
            <div className="mt-1 text-xs font-black tabular-nums text-emerald-500">
              {formatPrice(high)}
            </div>
          </div>
          <div className="rounded-2xl border border-line/10 bg-tile/30 p-2.5">
            <div className="text-[10px] text-silver">کمترین</div>
            <div className="mt-1 text-xs font-black tabular-nums text-red-500">
              {formatPrice(low)}
            </div>
          </div>
          <div className="rounded-2xl border border-line/10 bg-tile/30 p-2.5">
            <div className="text-[10px] text-silver">قیمت قبل</div>
            <div className="mt-1 text-xs font-black tabular-nums text-ink">
              {formatPrice(prevPrice)}
            </div>
          </div>
        </div>

        {/* ماشین‌حساب سریع */}
        <div className="mt-4 rounded-2xl border border-brand/15 bg-brand/5 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-brand">
            <Calculator size={15} />
            <span>محاسبه‌گر سریع</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              dir="ltr"
              inputMode="decimal"
              value={qty ? fa(qty) : ""}
              onChange={(e) =>
                setQty(toEnDigits(e.target.value).replace(/[^0-9.]/g, ""))
              }
              placeholder="۱"
              className="surface w-24 rounded-xl border border-line/15 px-3 py-2 text-center text-sm font-black outline-none focus:border-brand"
            />
            <div className="flex-1 text-left">
              <div className="text-[10px] text-silver">معادل {item.unit}ی</div>
              <div className="text-sm font-black tabular-nums text-ink">
                {formatPrice(totalToman)}{" "}
                <span className="text-[10px] font-bold text-silver">{item.unit}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}