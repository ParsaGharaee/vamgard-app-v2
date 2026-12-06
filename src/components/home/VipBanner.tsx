import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, Crown } from "lucide-react";

// موضوعاتی که روی بنر نمایش داده می‌شوند
const tags = ["چک برگشتی", "تسهیلات", "ضمانت‌ها"];

// بنر ورود به بخش استعلام ویژه
export function VipBanner() {
  return (
    <div className="relative z-10 mb-4 mt-3 px-4">
      <Link
        href="/vip"
        className="relative block overflow-hidden rounded-3xl bg-brand text-white shadow-lg transition active:scale-[0.98]"
      >
        {/* سایه‌روشن و دایره‌های تزئینی */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-l from-black/0 to-black/30" />
        <div className="pointer-events-none absolute -right-10 -top-14 h-32 w-32 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-16 right-24 h-32 w-32 rounded-full border-[16px] border-white/5" />

        <div className="relative flex items-center gap-2 p-4">
          {/* متن */}
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-900">
              <Crown size={12} />
              ویژه
            </span>

            <h2 className="mt-2 text-[17px] font-black leading-7">
              استعلام جامع اعتباری
            </h2>
            <p className="mt-0.5 text-[11px] leading-5 text-white/80">
              پیش از معامله، وضعیت اعتباری را بررسی کنید
            </p>

            <div className="mt-2 flex flex-wrap gap-1">
              {tags.map((t) => (
                <span
                  key={t}
                  className="rounded-md bg-white/15 px-1.5 py-0.5 text-[9.5px] font-bold"
                >
                  {t}
                </span>
              ))}
            </div>

            <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-black text-slate-900">
              شروع استعلام
              <ChevronLeft size={15} />
            </span>
          </div>

          {/* تصویر */}
          <Image
            src="/icons/vip-report.svg"
            alt=""
            width={124}
            height={124}
            unoptimized
            priority
            className="h-[124px] w-[124px] shrink-0"
          />
        </div>
      </Link>
    </div>
  );
}
