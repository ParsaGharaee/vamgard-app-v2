import type { Analysis, AnalystStats } from "./analysis";

/** حداقل تعداد تحلیل بسته‌شده برای ورود به جدول برترین‌ها */
export const MIN_CLOSED_FOR_RANKING = 20;

/**
 * حد پایین بازه‌ی اطمینان ویلسون.
 * «۴ از ۴» را با «۸۰ از ۱۰۰» منصفانه مقایسه می‌کند:
 * نمونه‌ی کوچک امتیاز پایین‌تری می‌گیرد.
 */
export function wilsonLowerBound(
  wins: number,
  total: number,
  z = 1.96,
): number {
  if (total === 0) return 0;
  const p = wins / total;
  const z2 = z * z;
  const center = p + z2 / (2 * total);
  const margin = z * Math.sqrt((p * (1 - p) + z2 / (4 * total)) / total);
  return (center - margin) / (1 + z2 / total);
}

/** نسبت ریسک به ریوارد یک تحلیل: فاصله تا هدف تقسیم بر فاصله تا حد ضرر */
export function riskReward(
  a: Pick<Analysis, "entry" | "target" | "stopLoss">,
): number {
  const risk = Math.abs(a.entry - a.stopLoss);
  if (risk === 0) return 0;
  return Math.abs(a.target - a.entry) / risk;
}

/** محاسبه‌ی آمار یک تحلیلگر از روی تحلیل‌هایش */
export function computeStats(all: Analysis[], analystId: string): AnalystStats {
  const mine = all.filter((a) => a.analystId === analystId);
  const closedList = mine
    .filter((a) => a.status !== "open")
    .sort(
      (x, y) =>
        new Date(x.closedAt ?? x.createdAt).getTime() -
        new Date(y.closedAt ?? y.createdAt).getTime(),
    );

  const wins = closedList.filter((a) => a.status === "hit_target").length;
  const closed = closedList.length;
  const rrs = closedList.map(riskReward);

  return {
    closed,
    wins,
    losses: closed - wins,
    openCount: mine.length - closed,
    winRate: closed ? wins / closed : 0,
    wilson: wilsonLowerBound(wins, closed),
    avgRR: rrs.length ? rrs.reduce((s, v) => s + v, 0) / rrs.length : 0,
    recent: closedList.slice(-24).map((a) => a.status),
  };
}
