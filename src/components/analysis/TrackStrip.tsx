import type { AnalysisStatus } from "@/src/components/analysis/analysis";

/**
 * «نوار سابقه»: هر تحلیل بسته‌شده یک میله است.
 * سبز = موفق، قرمز = ناموفق (کوتاه‌تر). باخت‌ها قابل پنهان شدن نیستند.
 */
export default function TrackStrip({ results }: { results: AnalysisStatus[] }) {
  if (results.length === 0) {
    return <p className="text-xs text-silver">هنوز تحلیلی بسته نشده است.</p>;
  }
  return (
    <div
      className="no-scrollbar flex h-6 items-end gap-[3px] overflow-x-auto"
      role="img"
      aria-label={`نتیجه‌ی ${results.length} تحلیل آخر`}
    >
      {results.map((r, i) => (
        <span
          key={i}
          className={`w-1.5 shrink-0 rounded-sm ${r === "hit_target" ? "h-6 bg-win" : "h-3 bg-loss"}`}
        />
      ))}
    </div>
  );
}
