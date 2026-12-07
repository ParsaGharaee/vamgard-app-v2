"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { ServiceHeader } from "@/src/components/services/shared";
import { MarketCard } from "@/src/components/market/MarketCard";
import { MarketDetailSheet } from "@/src/components/market/MarketDetailSheet";
import {
  getMockMarketData,
  type MarketCategory,
  type MarketItem,
} from "@/src/lib/market/mock-data";
import { fetchLiveMarketData } from "@/src/lib/market/live";
import { fa } from "@/src/lib/format";

type FilterTab = "all" | MarketCategory;

const TABS: { id: FilterTab; label: string }[] = [
  { id: "all", label: "همه" },
  { id: "currency", label: "ارز" },
  { id: "gold", label: "طلا" },
  { id: "coin", label: "سکه" },
];

function formatTime(iso: string) {
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "هم‌اکنون";
  }
}

export default function MarketPage() {
  const [data, setData] = useState(() => getMockMarketData());
  const [tab, setTab] = useState<FilterTab>("all");
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<MarketItem | null>(null);
  const [source, setSource] = useState<"live" | "fallback">("fallback");

  useEffect(() => {
    let cancelled = false;
    void fetchLiveMarketData().then((live) => {
      if (cancelled) return;
      setData(live);
      setSource("live");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.items.filter((item) => {
      const matchTab = tab === "all" || item.category === tab;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q);
      return matchTab && matchQuery;
    });
  }, [data.items, tab, query]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const live = await fetchLiveMarketData();
      setData(live);
      setSource("live");
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="app-bg relative mx-auto flex h-screen max-w-[430px] flex-col overflow-hidden text-[#18222D] sm:shadow-[0_0_60px_rgba(8,123,255,.25)]">
      <ServiceHeader title="بازار ارز، طلا و سکه" />

      <div className="px-4 pt-3 space-y-2.5">
        <div className="flex items-center justify-between text-[11px] text-silver">
          <span>
            آخرین بروزرسانی:{" "}
            <strong className="text-ink">{formatTime(data.updatedAt)}</strong>
            {source === "live" ? (
              <span className="mr-2 text-emerald-500">· از وام‌گرد</span>
            ) : null}
          </span>
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1 rounded-xl bg-tile px-2.5 py-1 text-[11px] font-bold text-brand active:scale-95 transition-transform"
          >
            <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} />
            <span>بروزرسانی</span>
          </button>
        </div>

        <div className="relative">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی دلار، طلای ۱۸ عیار، سکه..."
            className="surface w-full rounded-2xl border border-line/10 py-2.5 pr-10 pl-3 text-xs font-bold outline-none focus:border-brand placeholder:text-silver/60"
          />
          <Search
            size={16}
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-silver"
          />
        </div>

        <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-line/10 bg-tile/40 p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl py-2 text-xs font-extrabold transition-all ${
                tab === t.id ? "bg-brand text-white shadow-sm" : "text-silver"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <main className="flex-1 overflow-y-auto px-4 py-3 pb-10 space-y-2.5 no-scrollbar">
        {filteredItems.length === 0 ? (
          <div className="surface rounded-2xl border border-line/10 p-8 text-center text-xs text-silver">
            موردی با عبارت «{query}» پیدا نشد.
          </div>
        ) : (
          filteredItems.map((item) => (
            <MarketCard
              key={item.id}
              item={item}
              onClick={() => setSelected(item)}
            />
          ))
        )}

        <p className="pt-2 text-center text-[10px] text-silver">
          تعداد {fa(filteredItems.length)} دارایی · منبع: vamgard.org/nerkh-rooz
        </p>
      </main>

      <MarketDetailSheet item={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
