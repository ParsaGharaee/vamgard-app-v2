"use client";

import { useState } from "react";
import { BadgeCheck, Building2, Check, MoreHorizontal, Store, type LucideIcon } from "lucide-react";
import { VamButton } from "@/src/components/services/shared";
import type { BusinessType, StepProps } from "@/src/components/verify/types";

const OPTIONS: { id: BusinessType; title: string; icon: LucideIcon }[] = [
  { id: "company", title: "شرکت", icon: Building2 },
  { id: "craft", title: "مجوز صنفی", icon: Store },
  { id: "license", title: "پروانه بهره‌برداری", icon: BadgeCheck },
  { id: "other", title: "موارد دیگر", icon: MoreHorizontal },
];

export function BusinessTypeStep({ data, update, onNext }: StepProps) {
  const [showError, setShowError] = useState(false);

  const handleNext = () => {
    if (!data.businessType) return setShowError(true);
    onNext();
  };

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-sm font-extrabold text-ink">نوع کسب‌وکار</h2>
        <p className="text-[11px] text-silver">لطفاً نوع کسب‌وکار خود را انتخاب کنید.</p>
      </div>

      <div role="radiogroup" aria-label="نوع کسب‌وکار" className="grid grid-cols-2 gap-3">
        {OPTIONS.map(({ id, title, icon: Icon }) => {
          const active = data.businessType === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                update({ businessType: id });
                setShowError(false);
              }}
              className={`surface relative flex flex-col items-start gap-3 rounded-3xl p-3.5 text-right transition active:scale-[0.98] ${
                active ? "ring-2 ring-brand" : ""
              }`}
            >
              <span className="flex w-full items-center justify-between">
                <span
                  className={`grid h-10 w-10 place-items-center rounded-2xl transition ${
                    active ? "bg-brand text-white" : "bg-brand/10 text-accent"
                  }`}
                >
                  <Icon size={20} />
                </span>
                <span
                  className={`grid h-6 w-6 place-items-center rounded-full border-2 transition ${
                    active ? "border-brand bg-brand text-white" : "border-silver/40"
                  }`}
                >
                  {active && <Check size={14} strokeWidth={3.5} />}
                </span>
              </span>
              <span className="text-[13px] font-extrabold text-ink">{title}</span>
            </button>
          );
        })}
      </div>

      {showError && <p className="text-center text-[11px] font-bold text-red-500">یکی از موارد را انتخاب کنید.</p>}

      <p className="text-center text-[10.5px] text-silver">تا انتخاب نوع کسب‌وکار، مراحل بعدی قفل می‌ماند.</p>

      <VamButton onClick={handleNext}>ادامه</VamButton>
    </section>
  );
}
