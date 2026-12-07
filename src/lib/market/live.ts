import {
  MOCK_MARKET_ITEMS,
  type MarketCategory,
  type MarketItem,
  type MarketResponse,
} from "./mock-data";

type SiteItem = {
  id?: number;
  code?: string;
  displayName?: string;
  category?: string;
  priceToman?: number;
  unitLabel?: string;
  symbolLabel?: string;
  iconKey?: string;
  updatedAtUtc?: string;
};

type SiteSnapshot = {
  enabled?: boolean;
  updatedAtUtc?: string;
  items?: SiteItem[];
  chartSeries?: Record<string, { atUtc?: string; priceToman?: number }[]>;
};

/** Map site codes → app MarketTicker / market page ids. */
const CODE_TO_APP_ID: Record<string, string> = {
  usd_free: "usd",
  usd: "usd",
  eur: "eur",
  aed: "aed",
  gold18: "gold18",
  gold_18: "gold18",
  gold24: "gold24",
  sekeh_emami: "coin",
  sekeh_bahar: "bahar-coin",
  sekeh_nim: "half-coin",
  sekeh_rob: "quarter-coin",
  sekeh_gram: "gram-coin",
  mithqal: "mithqal",
};

function asCategory(raw?: string): MarketCategory {
  const c = String(raw || "").toLowerCase();
  if (c === "gold") return "gold";
  if (c === "coin") return "coin";
  return "currency";
}

function changeFromSeries(
  code: string,
  chart?: Record<string, { priceToman?: number }[]>,
): number {
  const series = chart?.[code];
  if (!series || series.length < 2) return 0;
  const last = Number(series[series.length - 1]?.priceToman || 0);
  const prev = Number(series[series.length - 2]?.priceToman || 0);
  if (!prev || !last) return 0;
  return Math.round(((last - prev) / prev) * 10000) / 100;
}

function historyFromSeries(
  code: string,
  chart?: Record<string, { priceToman?: number }[]>,
): number[] {
  const series = chart?.[code] || [];
  const prices = series
    .map((p) => Number(p.priceToman || 0))
    .filter((n) => n > 0);
  if (prices.length >= 2) {
    const max = Math.max(...prices);
    return prices.slice(-12).map((n) => Math.round((n / max) * 120));
  }
  return [100, 102, 101, 104, 103, 106, 108, 107, 110, 112];
}

function mapSiteItem(
  item: SiteItem,
  chart?: Record<string, { priceToman?: number }[]>,
): MarketItem | null {
  const code = String(item.code || "").trim();
  if (!code) return null;
  const price = Number(item.priceToman || 0);
  if (!(price > 0)) return null;
  const appId = CODE_TO_APP_ID[code] || code;
  return {
    id: appId,
    title: String(item.displayName || code),
    subtitle: item.category === "gold" ? "هر گرم" : item.category === "coin" ? "بازار" : "بازار آزاد",
    price,
    unit: String(item.unitLabel || "تومان"),
    change: changeFromSeries(code, chart),
    category: asCategory(item.category),
    symbol: String(item.symbolLabel || item.iconKey || code.slice(0, 1).toUpperCase()),
    history: historyFromSeries(code, chart),
  };
}

export async function fetchLiveMarketData(): Promise<MarketResponse> {
  try {
    const res = await fetch("/api/market/rates", {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`market_http_${res.status}`);
    const snap = (await res.json()) as SiteSnapshot;
    if (!snap.enabled || !Array.isArray(snap.items) || snap.items.length === 0) {
      throw new Error("market_disabled");
    }
    const items = snap.items
      .map((i) => mapSiteItem(i, snap.chartSeries))
      .filter((x): x is MarketItem => Boolean(x));
    if (!items.length) throw new Error("market_empty");
    return {
      updatedAt: snap.updatedAtUtc || new Date().toISOString(),
      items,
    };
  } catch {
    return {
      updatedAt: new Date().toISOString(),
      items: MOCK_MARKET_ITEMS,
    };
  }
}
