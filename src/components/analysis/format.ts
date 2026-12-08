import type { AnalysisStatus, Market } from "./analysis";

/** فرمت عدد با ارقام فارسی و جداکننده‌ی هزارگان */
export const fa = (n: number, maxFraction = 2): string =>
  n.toLocaleString("fa-IR", { maximumFractionDigits: maxFraction });

/** نمایش درصد، مثلا ۰.۸ → ٪۸۰ */
export const faPercent = (ratio: number): string =>
  `٪${fa(Math.round(ratio * 100), 0)}`;

/** زمان نسبی فارسی، مثلا «۳ ساعت پیش» */
export function timeAgo(iso: string, nowMs: number): string {
  const diff = Math.max(0, nowMs - new Date(iso).getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return "همین الان";
  if (min < 60) return `${fa(min, 0)} دقیقه پیش`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${fa(hr, 0)} ساعت پیش`;
  return `${fa(Math.floor(hr / 24), 0)} روز پیش`;
}

export const MARKET_LABEL: Record<Market, string> = {
  bourse: "بورس",
  crypto: "ارز دیجیتال",
  gold: "طلا",
  forex: "فارکس",
};

export const STATUS_LABEL: Record<AnalysisStatus, string> = {
  open: "باز",
  hit_target: "به هدف رسید",
  hit_stop: "حد ضرر خورد",
  expired: "منقضی شد",
};
