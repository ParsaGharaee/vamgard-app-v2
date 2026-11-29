export type MarketCategory = "currency" | "gold" | "coin";

export type MarketItem = {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  unit: string;
  change: number;
  category: MarketCategory;
  symbol: string;
  history: number[];
};

export type MarketResponse = {
  updatedAt: string;
  items: MarketItem[];
};

export const MOCK_MARKET_ITEMS: MarketItem[] = [
  // ارز
  {
    id: "usd",
    title: "دلار آمریکا",
    subtitle: "بازار آزاد",
    price: 106350,
    unit: "تومان",
    change: 0.35,
    category: "currency",
    symbol: "$",
    history: [102, 105, 103, 108, 106, 110, 108, 114, 112, 118],
  },
  {
    id: "eur",
    title: "یورو",
    subtitle: "بازار آزاد",
    price: 123850,
    unit: "تومان",
    change: 0.62,
    category: "currency",
    symbol: "€",
    history: [102, 104, 103, 107, 106, 109, 108, 112, 115, 118],
  },
  {
    id: "aed",
    title: "درهم امارات",
    subtitle: "بازار آزاد",
    price: 28960,
    unit: "تومان",
    change: -0.18,
    category: "currency",
    symbol: "د.إ",
    history: [112, 110, 113, 109, 108, 111, 107, 110, 109, 108],
  },

  // طلا
  {
    id: "gold18",
    title: "طلای ۱۸ عیار",
    subtitle: "هر گرم",
    price: 11380000,
    unit: "تومان",
    change: 0.82,
    category: "gold",
    symbol: "18",
    history: [100, 103, 102, 105, 108, 106, 110, 112, 115, 120],
  },
  {
    id: "gold24",
    title: "طلای ۲۴ عیار",
    subtitle: "هر گرم",
    price: 15173000,
    unit: "تومان",
    change: 0.55,
    category: "gold",
    symbol: "24",
    history: [100, 102, 104, 103, 106, 108, 110, 109, 115, 118],
  },
  {
    id: "mithqal",
    title: "مثقال طلا",
    subtitle: "مثقال طلای ۱۷ عیار",
    price: 49300000,
    unit: "تومان",
    change: 0.41,
    category: "gold",
    symbol: "م",
    history: [100, 101, 104, 103, 106, 107, 109, 111, 113, 116],
  },

  // سکه
  {
    id: "coin",
    title: "سکه امامی",
    subtitle: "تمام سکه طرح جدید",
    price: 71750000,
    unit: "تومان",
    change: -0.2,
    category: "coin",
    symbol: "س",
    history: [115, 112, 114, 110, 108, 111, 109, 107, 110, 108],
  },
  {
    id: "half-coin",
    title: "نیم سکه",
    subtitle: "نیم سکه بهار آزادی",
    price: 39000000,
    unit: "تومان",
    change: 0.28,
    category: "coin",
    symbol: "½",
    history: [100, 102, 101, 104, 106, 105, 108, 110, 111, 114],
  },
  {
    id: "quarter-coin",
    title: "ربع سکه",
    subtitle: "ربع سکه بهار آزادی",
    price: 20000000,
    unit: "تومان",
    change: 1.12,
    category: "coin",
    symbol: "¼",
    history: [100, 103, 102, 106, 108, 107, 110, 113, 115, 120],
  },
  {
    id: "gram-coin",
    title: "سکه گرمی",
    subtitle: "یک گرمی",
    price: 10500000,
    unit: "تومان",
    change: -0.12,
    category: "coin",
    symbol: "۱",
    history: [110, 108, 111, 109, 107, 110, 108, 106, 107, 105],
  },
];

export function getMockMarketData(): MarketResponse {
  return {
    updatedAt: new Date().toISOString(),
    items: MOCK_MARKET_ITEMS,
  };
}
