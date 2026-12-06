"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { inquiryItems, type InquiryId } from "./inquiryData";

// پنجره‌ی انتظار هنگام دریافت استعلام
export function InquiryLoading({ items }: { items: InquiryId[] }) {
  const [slow, setSlow] = useState(false);
  const chosen = inquiryItems.filter((i) => items.includes(i.id));

  useEffect(() => {
    // اگر طول کشید، پیام اطمینان‌بخش نمایش داده شود
    const timer = setTimeout(() => setSlow(true), 10_000);

    // هشدار مرورگر قبل از بستن یا رفرش صفحه
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeunload", warn);
    };
  }, []);

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-loading-title"
      className="fixed inset-0 z-50 mx-auto flex max-w-[430px] items-center justify-center bg-black/60 px-6 backdrop-blur-sm"
    >
      <div className="w-full rounded-3xl bg-bg p-6 text-center shadow-2xl">
        {/* حلقه‌ی چرخان دور نشان امنیت */}
        <div className="relative mx-auto grid h-20 w-20 place-items-center">
          <div className="absolute inset-0 rounded-full border-4 border-brand/15" />
          <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-brand motion-reduce:animate-none" />
          <ShieldCheck size={30} className="text-accent" />
        </div>

        <h2 id="inquiry-loading-title" className="mt-5 text-base font-black">
          در حال دریافت استعلام
        </h2>
        <p role="status" className="mt-2 text-xs leading-6 text-silver">
          {slow
            ? "دریافت اطلاعات بیش از حد معمول طول کشیده است. لطفاً همچنان منتظر بمانید."
            : "درخواست شما در حال پردازش است. لطفاً شکیبا باشید."}
        </p>

        {/* فهرست استعلام‌های درخواستی */}
        <ul className="surface mt-5 space-y-3 rounded-2xl p-4 text-right">
          {chosen.map(({ id, title, icon: Icon }) => (
            <li key={id} className="flex items-center gap-2.5 text-xs font-bold">
              <Icon size={16} className="shrink-0 text-accent" />
              <span className="flex-1">{title}</span>
              <span className="h-2 w-2 animate-pulse rounded-full bg-brand motion-reduce:animate-none" />
            </li>
          ))}
        </ul>

        <p className="mt-4 text-[10.5px] text-silver">
          تا پایان عملیات، صفحه را نبندید و رفرش نکنید.
        </p>
      </div>
    </div>
  );
}
