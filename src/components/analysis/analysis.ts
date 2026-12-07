// ─────────────────────────────────────────────
// تایپ‌های اصلی دامنه: تحلیل، تحلیلگر، دیتابیس محلی
// ─────────────────────────────────────────────

/** بازارهایی که تحلیل در آن‌ها ثبت می‌شود */
export type Market = 'bourse' | 'crypto' | 'gold' | 'forex';

/** جهت معامله */
export type Direction = 'buy' | 'sell';

/**
 * وضعیت تحلیل:
 * open        → هنوز باز است
 * hit_target  → به هدف رسید (موفق)
 * hit_stop    → حد ضرر خورد (ناموفق)
 * expired     → مهلتش تمام شد بدون رسیدن به هدف یا حد ضرر (ناموفق)
 */
export type AnalysisStatus = 'open' | 'hit_target' | 'hit_stop' | 'expired';

export interface Analysis {
  id: string;
  analystId: string;
  symbol: string; // مثلا BTC/USDT یا فولاد
  market: Market;
  direction: Direction;
  entry: number; // قیمت ورود
  target: number; // هدف
  stopLoss: number; // حد ضرر
  summary: string; // خلاصه‌ی عمومی (برای همه قابل مشاهده است)
  createdAt: string; // زمان ثبت (ISO) — بعد از انتشار قفل می‌شود
  expiresAt: string; // مهلت اعتبار تحلیل (ISO)
  status: AnalysisStatus;
  closedAt?: string; // زمان بسته شدن (ISO)
}

export interface Analyst {
  id: string;
  name: string;
  handle: string; // نام کاربری، مثلا @sara
  bio: string;
  markets: Market[];
  verified: boolean; // نشان «تحلیلگر تأییدشده»
  monthlyPrice: number; // قیمت اشتراک ماهانه به تومان؛ ۰ یعنی اشتراک ندارد
  commitment: string; // تعهد انتشار، مثلا «هر روز ساعت ۱۶ و ۱۷»
}

/** ساختار کل داده‌ی ذخیره‌شده (فعلا در localStorage؛ بعدا با API جایگزین کنید) */
export interface DB {
  analysts: Analyst[];
  analyses: Analysis[];
  follows: string[]; // شناسه‌ی تحلیلگرهایی که بیننده فالو کرده
  subscriptions: string[]; // شناسه‌ی تحلیلگرهایی که بیننده مشترکشان است
}

/** آمار محاسبه‌شده‌ی یک تحلیلگر */
export interface AnalystStats {
  closed: number; // تعداد تحلیل‌های بسته‌شده
  wins: number;
  losses: number;
  openCount: number;
  winRate: number; // بین ۰ تا ۱
  wilson: number; // حد پایین بازه‌ی اطمینان ویلسون (برای رتبه‌بندی منصفانه)
  avgRR: number; // میانگین نسبت ریسک به ریوارد
  recent: AnalysisStatus[]; // نتیجه‌ی آخرین تحلیل‌های بسته‌شده (برای نوار سابقه)
}
