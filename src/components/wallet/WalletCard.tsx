"use client";

import { useState } from "react";
import { Wallet, CreditCard, ArrowUpRight, Wifi } from "lucide-react";

interface WalletCardProps {
  balance?: number;
  onCharge?: () => void;
  onTransactions?: () => void;
}

export default function WalletCard({ balance = 2500000 }: WalletCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showBalance] = useState(true);

  const formattedBalance = balance.toLocaleString("fa-IR");

  return (
    <div dir="rtl" className="w-full">
      <div className="relative mx-auto w-full max-w-[430px] px-3 pt-7">
        {/* Bank Card - پشت کیف */}
        <div
          className={`
            absolute inset-x-7 top-0 h-[185px]
            overflow-hidden rounded-t-[28px]
            border border-blue-400/30
            bg-gradient-to-br from-[#168EF4] via-[#0874D7] to-[#064B9C]
            transition-all duration-700 ease-[cubic-bezier(.22,1,.36,1)]
            ${
              isOpen
                ? "-translate-y-[65px] rotate-[-3deg] scale-[0.97] shadow-none"
                : "translate-y-7 rotate-0 scale-100 shadow-[0_-8px_35px_rgba(0,112,255,0.12)]"
            }
          `}
        >
          {/* Card decoration */}
          <div className="pointer-events-none absolute -left-12 -top-16 h-52 w-52 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -left-7 -top-12 h-44 w-44 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,transparent_30%,rgba(255,255,255,0.09)_30.2%,transparent_30.8%,transparent_65%,rgba(255,255,255,0.06)_65.2%,transparent_65.8%)]" />

          <div className="p-5">
            <p className="text-[10px] text-blue-100/75">موجودی قابل استفاده</p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-[25px] font-black text-white">
                {showBalance ? formattedBalance : "••••••"}
              </span>
              <span className="text-[10px] text-blue-100/80">تومان</span>
            </div>
          </div>

          <div className="absolute left-6 top-6 flex items-center gap-2">
            <div className="h-8 w-11 rounded-md border border-white/40 bg-gradient-to-br from-[#e5d7b6] to-[#a99c83] shadow-inner">
              <div className="grid h-full grid-cols-2">
                <div className="border-r border-black/20" />
                <div />
              </div>
            </div>
          </div>

          <div className="absolute bottom-13 left-6 text-white/90">
            <Wifi size={25} className="rotate-90" />
          </div>

          <div className="absolute bottom-13 right-6 text-[11px] font-bold tracking-[3px] text-white/80">
            VAMGARD
          </div>
        </div>

        {/* Leather Wallet */}
        <div
          onClick={() => setIsOpen((prev) => !prev)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setIsOpen((prev) => !prev);
            }
          }}
          aria-label="باز و بسته کردن کیف پول"
          className="
            group relative z-10 mt-[38px] cursor-pointer
            rounded-[27px] border border-line/15
            bg-card p-[7px]
            shadow-[var(--sh)]
            transition-transform duration-300
            active:scale-[0.99]
          "
        >
          {/* Outer stitching */}
          <div
            className="
              relative overflow-hidden rounded-[22px]
              border-[1.5px] border-dashed border-brand/60
              bg-tile/55
              px-4 pb-5 pt-5
            "
          >
            {/* Leather texture */}
            <div
              className="
                pointer-events-none absolute inset-0 opacity-[0.14]
                bg-[radial-gradient(ellipse_at_20%_30%,currentColor_0.5px,transparent_1px),radial-gradient(ellipse_at_70%_60%,currentColor_0.6px,transparent_1px)]
                bg-[length:7px_7px] text-silver
              "
            />

            {/* Wallet Header */}
            <div className="relative flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] border border-brand/15 bg-brand/12 text-brand">
                  <Wallet size={24} />
                </div>

                <div>
                  <h2 className="text-[15px] font-extrabold text-ink">
                    کیف پول
                  </h2>
                  <p className="mt-1 text-[10px] text-silver">
                    موجودی و پرداخت‌های شما
                  </p>
                </div>
              </div>

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line/15 bg-card text-brand transition-transform duration-500">
                <ArrowUpRight
                  size={17}
                  className={`transition-transform duration-500 ${
                    isOpen ? "rotate-90" : ""
                  }`}
                />
              </div>
            </div>

            {/* Wallet Buttons */}
            <div className="relative mt-4 flex items-center justify-between gap-2" />

            {/* Click hint */}
            <div className="relative mt-4 flex items-center justify-center gap-1.5 text-[9px] text-silver/70">
              <CreditCard size={12} />
              {isOpen
                ? "برای بستن کارت لمس کنید"
                : "برای مشاهده کارت بانکی لمس کنید"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
