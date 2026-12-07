"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChartNoAxesCombined,
  ArrowLeft,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

import { fa } from "@/src/lib/format";
import { MOCK_MARKET_ITEMS, type MarketItem } from "@/src/lib/market/mock-data";
import { fetchLiveMarketData } from "@/src/lib/market/live";
import { MarketAssetIcon } from "./MarketAssetIcon";

const marketCards = [
  { id: "usd", title: "دلار آمریکا", unit: "تومان" },
  { id: "gold18", title: "طلای ۱۸ عیار", unit: "تومان" },
  { id: "coin", title: "سکه امامی", unit: "تومان" },
];

const formatPrice = (n: number) => fa(n.toLocaleString("en-US"));

export function MarketTicker() {
  const router = useRouter();
  const [items, setItems] = useState<MarketItem[]>(MOCK_MARKET_ITEMS);

  useEffect(() => {
    let cancelled = false;
    void fetchLiveMarketData().then((data) => {
      if (!cancelled && data.items?.length) setItems(data.items);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mt-3 mb-4 grid grid-cols-2 gap-2 px-4">
      {marketCards.map((card) => {
        const item = items.find((price) => price.id === card.id);
        if (!item) return null;

        const positive = item.change >= 0;

        return (
          <button
            key={card.id}
            type="button"
            onClick={() => router.push("/market")}
            className="surface flex min-w-0 flex-col justify-between rounded-2xl border border-line/10 px-3 py-2.5 text-right transition-transform active:scale-[0.98]"
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="grid h-7 w-7 shrink-0 place-items-center">
                  <MarketAssetIcon id={card.id} fallback={item.symbol} size={20} />
                </span>
                <span className="truncate text-[11px] font-extrabold text-ink">
                  {card.title}
                </span>
              </div>

              <span
                className={`inline-flex shrink-0 items-center gap-0.5 rounded-lg px-1.5 py-0.5 text-[9.5px] font-extrabold ${
                  positive
                    ? "bg-emerald-500/10 text-emerald-500"
                    : "bg-red-500/10 text-red-500"
                }`}
              >
                {positive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                {fa(Math.abs(item.change))}٪
              </span>
            </div>

            <div className="mt-2 flex items-baseline justify-between gap-1">
              <span className="truncate text-sm font-black tabular-nums text-ink">
                {formatPrice(item.price)}
              </span>
              <span className="shrink-0 text-[9px] text-silver">{card.unit}</span>
            </div>
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => router.push("/market")}
        className="surface flex min-w-0 items-center justify-between gap-2 rounded-2xl border border-brand/20 bg-brand/5 px-3 py-2.5 text-right transition-transform active:scale-[0.98]"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand/15">
            <ChartNoAxesCombined size={17} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[11px] font-extrabold">مشاهده همه</div>
            <div className="truncate text-[9px] text-silver">ارز، طلا و سکه</div>
          </div>
        </div>
        <ArrowLeft size={14} className="shrink-0" />
      </button>
    </div>
  );
}
