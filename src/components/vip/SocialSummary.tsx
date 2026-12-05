"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Share2 } from "lucide-react";
import {
  FaGlobe,
  FaInstagram,
  FaLinkedinIn,
  FaTelegram,
  FaYoutube,
} from "react-icons/fa6";

const networks = [
  {
    id: "instagram",
    title: "اینستاگرام",
    icon: FaInstagram,
    color:
      "bg-gradient-to-tr from-[#FEDA75] via-[#D62976] to-[#4F5BD5] text-white",
    base: "https://instagram.com/",
  },
  {
    id: "telegram",
    title: "تلگرام",
    icon: FaTelegram,
    color: "bg-[#229ED9] text-white",
    base: "https://t.me/",
  },
  {
    id: "youtube",
    title: "یوتیوب",
    icon: FaYoutube,
    color: "bg-[#FF0000] text-white",
    base: "https://youtube.com/@",
  },
  {
    id: "linkedin",
    title: "لینکدین",
    icon: FaLinkedinIn,
    color: "bg-[#0A66C2] text-white",
    base: "https://linkedin.com/in/",
  },
  {
    id: "website",
    title: "وب‌سایت",
    icon: FaGlobe,
    color: "bg-brand/10 text-accent",
    base: "https://",
  },
] as const;

type NetworkId = (typeof networks)[number]["id"];
// برای هر شبکه می‌تواند چند آیدی وجود داشته باشد
export type SocialList = Partial<Record<NetworkId, string[]>>;

const num = (n: number) => n.toLocaleString("fa-IR");

export function SocialSummary({ accounts }: { accounts: SocialList }) {
  const [open, setOpen] = useState<NetworkId | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const total = networks.reduce(
    (sum, n) => sum + (accounts[n.id]?.length ?? 0),
    0,
  );

  // بستن منو با کلیک بیرون از آن یا کلید Escape
  useEffect(() => {
    if (!open) return;

    const onPointer = (e: PointerEvent) => {
      const current = gridRef.current?.querySelector(
        `[data-network="${open}"]`,
      );
      if (!current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };

    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <section dir="rtl" className="surface mt-3 rounded-3xl p-4">
      {/* سربرگ کارت */}
      <div className="flex items-center gap-2.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand/10 text-accent">
          <Share2 size={20} />
        </span>
        <div className="flex-1">
          <h2 className="text-[13px] font-extrabold">
            حضور در شبکه‌های اجتماعی
          </h2>
          <p className="text-[10.5px] text-silver">اعلام‌شده توسط خود شخص</p>
        </div>
        <span className="rounded-full bg-brand/15 px-2.5 py-1 text-[10px] font-bold text-accent">
          {num(total)} حساب
        </span>
      </div>

      {/* دو کارت در هر ردیف */}
      <div ref={gridRef} className="mt-4 grid grid-cols-2 gap-2.5">
        {networks.map(({ id, title, icon: Icon, color, base }) => {
          const list = accounts[id] ?? [];
          const isOpen = open === id;

          return (
            <div
              key={id}
              data-network={id}
              className={`relative ${isOpen ? "z-30" : ""}`}
            >
              <button
                type="button"
                disabled={!list.length}
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : id)}
                className={`flex w-full items-center gap-2 rounded-2xl border p-2.5 text-right transition active:scale-[0.97] disabled:opacity-45 ${
                  isOpen ? "border-brand bg-brand/10" : "border-silver/20"
                }`}
              >
                <span
                  className={`ralative h-7 w-7 shrink-0 place-items-center rounded-xl ${color}`}
                >
                  <Icon
                    size={17}
                    aria-hidden
                    className="left-1 absolute top-1/2 -translate-y-1/2 "
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11.5px] font-extrabold">
                    {title}
                  </span>
                  <span className="block text-[10px] text-silver">
                    {list.length ? `${num(list.length)} حساب` : "ثبت نشده"}
                  </span>
                </span>
                {list.length > 0 && (
                  <ChevronDown
                    size={14}
                    className={`shrink-0 text-silver transition ${isOpen ? "rotate-180" : ""}`}
                  />
                )}
              </button>

              {/* منوی بازشو که روی بقیه‌ی کارت‌ها می‌آید */}
              {isOpen && (
                <ul className="absolute inset-x-0 top-full mt-1.5 max-h-44 overflow-y-auto rounded-2xl border border-silver/20 bg-bg p-1.5 shadow-xl">
                  {list.map((handle) => (
                    <li key={handle}>
                      <a
                        dir="ltr"
                        href={base + encodeURI(handle)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setOpen(null)}
                        className="block truncate rounded-xl px-2.5 py-2 text-left text-[11px] font-bold hover:bg-brand/10"
                      >
                        {handle}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
