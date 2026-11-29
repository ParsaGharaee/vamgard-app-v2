"use client";

import { useId } from "react";
import { TrendingUp, TrendingDown } from "lucide-react";

import { fa } from "@/src/lib/format";
import type { MarketItem } from "@/src/lib/market/mock-data";
import { MarketAssetIcon } from "./MarketAssetIcon";

type Props = {
  item: MarketItem;
  onClick?: () => void;
};

const formatPrice = (n: number) => fa(Math.round(n).toLocaleString("en-US"));

/** ساخت منحنی نرم Bezier بین نقاط */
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

/** تبدیل history نرمال‌شده به اعداد واقعی متناسب با قیمت دارایی */
function toRealSeries(item: MarketItem) {
  const base = item.history;
  const last = base[base.length - 1] || 100;
  const min = Math.min(...base);
  const max = Math.max(...base);
  const span = max - min || 1;

  return base.map((v, i) => {
    if (i === base.length - 1) return item.price;
    const norm = (v - last) / span;
    return Math.round(item.price * (1 + norm * 0.035));
  });
}

function CardSparkline({
  series,
  positive,
}: {
  series: number[];
  positive: boolean;
}) {
  const gradId = useId();
  const w = 260;
  const h = 54;
  const padX = 6;
  const padY = 8;

  const min = Math.min(...series);
  const max = Math.max(...series);
  const range = max - min || 1;
  const strokeColor = positive ? "#22c55e" : "#ef4444";

  const coords = series.map((val, idx) => {
    const x = padX + (idx / Math.max(1, series.length - 1)) * (w - padX * 2);
    const y = h - padY - ((val - min) / range) * (h - padY * 2);
    return { x, y };
  });

  const linePath = buildSmoothPath(coords);
  const last = coords[coords.length - 1];
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${last.x.toFixed(1)} ${h} L ${coords[0].x.toFixed(1)} ${h} Z`
      : "";

  return (
    <div className="mt-3 rounded-2xl border border-line/10 bg-tile/30 px-3 py-2.5">
      <div className="mb-1 flex items-center justify-between text-[10px] tabular-nums">
        <span className="text-silver">
          سقف: <strong className="text-ink">{formatPrice(max)}</strong>
        </span>
        <span className="text-silver">
          کف: <strong className="text-ink">{formatPrice(min)}</strong>
        </span>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-12 w-full overflow-visible"
        preserveAspectRatio="none"
        aria-hidden
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        <line
          x1={padX}
          x2={w - padX}
          y1={h / 2}
          y2={h / 2}
          stroke="currentColor"
          strokeOpacity={0.08}
          strokeDasharray="3 3"
          strokeWidth={1}
        />

        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {last && (
          <>
            <circle cx={last.x} cy={last.y} r="6" fill={strokeColor} fillOpacity="0.2" />
            <circle cx={last.x} cy={last.y} r="3.2" fill={strokeColor} stroke="#fff" strokeWidth="1.5" />
          </>
        )}
      </svg>
    </div>
  );
}

export function MarketCard({ item, onClick }: Props) {
  const positive = item.change >= 0;
  const series = toRealSeries(item);

  return (
    <button
      type="button"
      onClick={onClick}
      className="surface w-full rounded-[24px] border border-line/10 p-4 text-right shadow-sm transition-all duration-200 active:scale-[0.99]"
    >
      {/* ردیف بالا: اطلاعات دارایی و قیمت */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-tile/60">
            <MarketAssetIcon id={item.id} fallback={item.symbol} size={28} />
          </div>

          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold text-ink">
              {item.title}
            </div>
            <div className="mt-0.5 truncate text-[11px] text-silver">
              {item.subtitle}
            </div>
          </div>
        </div>

        <div className="shrink-0 text-left">
          <div className="text-base font-black tabular-nums text-ink">
            {formatPrice(item.price)}
            <span className="mr-1 text-[10px] font-bold text-silver">
              {item.unit}
            </span>
          </div>

          <div className="mt-1 flex justify-end">
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10.5px] font-extrabold ${
                positive
                  ? "bg-emerald-500/10 text-emerald-500"
                  : "bg-red-500/10 text-red-500"
              }`}
            >
              {positive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
              {fa(Math.abs(item.change))}٪
            </span>
          </div>
        </div>
      </div>

      {/* ردیف پایین: نمودار تمام‌عرض با اعداد سقف و کف */}
      <CardSparkline series={series} positive={positive} />
    </button>
  );
}