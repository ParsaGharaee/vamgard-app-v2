import type { Analysis, Analyst, AnalysisStatus, DB } from "./analysis";

/** شناسه‌ی تحلیلگرِ «خودِ کاربر» در صفحه‌ی /publisher */
export const ME_ANALYST_ID = "analyst-me";

export const SEED_ANALYSTS: Analyst[] = [
  {
    id: "analyst-1",
    name: "سارا کریمی",
    handle: "@sara_k",
    bio: "تحلیل تکنیکال بورس تهران، تمرکز روی سهام بزرگ.",
    markets: ["bourse"],
    verified: true,
    monthlyPrice: 490000,
    commitment: "هر روز ساعت ۱۶ و ۱۷",
  },
  {
    id: "analyst-2",
    name: "امیر رضایی",
    handle: "@amir_trade",
    bio: "ارز دیجیتال و طلا؛ معامله‌های کوتاه‌مدت و نوسانی.",
    markets: ["crypto", "gold"],
    verified: true,
    monthlyPrice: 790000,
    commitment: "روزی دو تحلیل، صبح و عصر",
  },
  {
    id: "analyst-3",
    name: "نیما صادقی",
    handle: "@nima_fx",
    bio: "تازه شروع کرده‌ام؛ فارکس و جفت‌ارزهای اصلی.",
    markets: ["forex"],
    verified: false,
    monthlyPrice: 0,
    commitment: "هفته‌ای سه تحلیل",
  },
  {
    id: ME_ANALYST_ID,
    name: "شما",
    handle: "@me",
    bio: "پروفایل من",
    markets: ["bourse"],
    verified: false,
    monthlyPrice: 300000,
    commitment: "هر روز ساعت ۱۶",
  },
];

const DAY = 86400000;
const BASE = new Date("2026-11-01T10:00:00Z").getTime();

/** ساخت تحلیل‌های بسته‌شده‌ی نمونه با تعداد برد و باخت مشخص (برای نمایش آمار) */
function makeClosed(
  analystId: string,
  symbol: string,
  wins: number,
  losses: number,
  startIdx: number,
): Analysis[] {
  const list: Analysis[] = [];
  const total = wins + losses;
  for (let i = 0; i < total; i++) {
    // باخت‌ها را به‌صورت پراکنده بین بردها پخش می‌کنیم
    const isLoss =
      losses > 0 &&
      i % Math.max(1, Math.floor(total / losses)) === 3 &&
      list.filter((x) => x.status !== "hit_target").length < losses;
    const status: AnalysisStatus = isLoss
      ? i % 2
        ? "hit_stop"
        : "expired"
      : "hit_target";
    const created = BASE + (startIdx + i) * DAY * 0.7;
    list.push({
      id: `${analystId}-c${startIdx + i}`,
      analystId,
      symbol,
      market: "bourse",
      direction: "buy",
      entry: 1000,
      target: 1060,
      stopLoss: 970,
      summary: "تحلیل بسته‌شده‌ی نمونه.",
      createdAt: new Date(created).toISOString(),
      expiresAt: new Date(created + 3 * DAY).toISOString(),
      status,
      closedAt: new Date(created + DAY).toISOString(),
    });
  }
  return list;
}

const NOW = new Date("2026-12-06T09:00:00Z").getTime();

const openOnes: Analysis[] = [
  {
    id: "open-1",
    analystId: "analyst-1",
    symbol: "فولاد",
    market: "bourse",
    direction: "buy",
    entry: 3850,
    target: 4120,
    stopLoss: 3720,
    summary:
      "شکست مقاومت ۳۸۰۰ با حجم بالا؛ احتمال ادامه‌ی روند صعودی کوتاه‌مدت.",
    createdAt: new Date(NOW - 3 * 3600000).toISOString(),
    expiresAt: new Date(NOW + 4 * DAY).toISOString(),
    status: "open",
  },
  {
    id: "open-2",
    analystId: "analyst-2",
    symbol: "BTC/USDT",
    market: "crypto",
    direction: "sell",
    entry: 98500,
    target: 94000,
    stopLoss: 100200,
    summary: "واگرایی نزولی در تایم‌فریم چهارساعته و رد شدن از ناحیه‌ی عرضه.",
    createdAt: new Date(NOW - 5 * 3600000).toISOString(),
    expiresAt: new Date(NOW + 2 * DAY).toISOString(),
    status: "open",
  },
  {
    id: "open-3",
    analystId: "analyst-2",
    symbol: "XAU/USD",
    market: "gold",
    direction: "buy",
    entry: 2650,
    target: 2720,
    stopLoss: 2620,
    summary: "برگشت از حمایت کلیدی؛ ریسک به ریوارد مناسب.",
    createdAt: new Date(NOW - 26 * 3600000).toISOString(),
    expiresAt: new Date(NOW + 3 * DAY).toISOString(),
    status: "open",
  },
  {
    id: "open-4",
    analystId: "analyst-3",
    symbol: "EUR/USD",
    market: "forex",
    direction: "buy",
    entry: 1.054,
    target: 1.068,
    stopLoss: 1.047,
    summary: "الگوی کف دوقلو روی نمودار روزانه.",
    createdAt: new Date(NOW - 8 * 3600000).toISOString(),
    expiresAt: new Date(NOW + 5 * DAY).toISOString(),
    status: "open",
  },
];

export const SEED_ANALYSES: Analysis[] = [
  ...makeClosed("analyst-1", "شپنا", 31, 9, 0), // ۴۰ تحلیل، ۷۷٪ موفق
  ...makeClosed("analyst-2", "ETH/USDT", 22, 8, 100), // ۳۰ تحلیل، ۷۳٪ موفق
  ...makeClosed("analyst-3", "GBP/USD", 4, 0, 200), // «۴ از ۴» — نمونه‌ی کوچک!
  ...openOnes,
];

export const SEED_DB: DB = {
  analysts: SEED_ANALYSTS,
  analyses: SEED_ANALYSES,
  follows: [],
  subscriptions: [],
};
