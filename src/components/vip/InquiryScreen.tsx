"use client";

import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  Inbox,
  Lock,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { InquiryId, InquiryItem, inquiryItems } from "./inquiryData";
import { money } from "./utils";

const defaultIds = inquiryItems
  .filter((i) => i.required || i.defaultSelected)
  .map((i) => i.id);

// آخرین انتخاب کاربر؛ با برگشت از مرحله‌ی بعد از بین نمی‌رود
let lastSelected = defaultIds;

type Props = {
  balance?: number; // موجودی کیف پول (تومان)
  onContinue?: (items: InquiryId[]) => void; // رفتن به مرحله‌ی بعد
  onTopUp?: () => void; // رفتن به صفحه‌ی افزایش موجودی
};

export function InquiryScreen({ balance = 0, onContinue, onTopUp }: Props) {
  const [selected, setSelected] = useState<InquiryId[]>(lastSelected);

  const chosen = inquiryItems.filter((i) => selected.includes(i.id));
  const total = chosen.reduce((sum, i) => sum + i.price, 0);

  const allSelected = selected.length === inquiryItems.length;

  const toggle = (item: InquiryItem) => {
    if (item.required) return; // مورد اجباری قابل حذف نیست
    setSelected((prev) =>
      prev.includes(item.id)
        ? prev.filter((id) => id !== item.id)
        : [...prev, item.id],
    );
  };

  // انتخاب همه، یا برگشت به فقط موارد اجباری
  const toggleAll = () =>
    setSelected(
      inquiryItems.filter((i) => !allSelected || i.required).map((i) => i.id),
    );

  return (
    <div dir="rtl" className="bg-bg px-4 pt-4">
      {/* کارت معرفی و کیف پول */}
      <div className="relative overflow-hidden rounded-3xl bg-brand p-5 text-white">
        {/* دایره‌های تزئینی */}
        <div className="pointer-events-none absolute -left-10 -top-12 h-36 w-36 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-14 left-16 h-28 w-28 rounded-full border-[14px] border-white/10" />

        <div className="relative">
          <div className="flex items-center gap-2">
            <ShieldCheck size={22} />
            <h1 className="text-xl font-black">استعلام جامع</h1>
          </div>
          <p className="mt-1 text-[11px] text-white/80">
            استعلام اعتباری برای کسب‌وکارهای صنفی و حقوقی
          </p>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-black/20 p-3 backdrop-blur-sm">
            <div className="flex items-center gap-2.5">
              <Wallet size={20} />
              <div>
                <div className="text-[10.5px] text-white/75">
                  موجودی کیف پول
                </div>
                <div className="text-base font-black">
                  {money(balance)} تومان
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onTopUp}
              className="shrink-0 rounded-full bg-accent px-3.5 py-2 text-xs font-bold text-onaccent transition active:scale-95"
            >
              افزایش موجودی
            </button>
          </div>
        </div>
      </div>

      {/* عنوان بخش انتخاب */}
      <div className="mb-3 mt-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-extrabold">چه چیزی استعلام شود؟</h2>
          <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-bold text-accent">
            {money(selected.length)} از {money(inquiryItems.length)}
          </span>
        </div>
        <button
          type="button"
          onClick={toggleAll}
          className="text-xs font-bold text-accent"
        >
          {allSelected ? "لغو همه" : "انتخاب همه"}
        </button>
      </div>

      {/* کارت‌های انتخابی */}
      <div className="grid grid-cols-2 gap-3">
        {inquiryItems.map((item) => (
          <InquiryCard
            key={item.id}
            item={item}
            active={selected.includes(item.id)}
            onToggle={() => toggle(item)}
          />
        ))}
      </div>

      {/* تاریخچه */}
      <div className="surface mt-4 flex flex-col items-center rounded-3xl p-5 text-center">
        <h2 className="text-sm font-extrabold">تاریخچه استعلامات</h2>
        <span className="mt-0.5 text-[10px] text-silver">
          {money(48)} ساعت اخیر
        </span>
        <Inbox size={32} className="mt-4 text-silver/60" />
        <p className="mt-2 text-xs text-silver">هنوز استعلامی انجام نشده است</p>
      </div>

      {/* نوار پرداخت چسبیده به پایین */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-4 bg-bg px-4 pb-4 pt-2">
        <div className="surface rounded-3xl p-3.5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-[10.5px] text-silver">
                هزینه {money(chosen.length)} استعلام
              </div>
              <div className="text-xl font-black text-accent">
                {money(total)}{" "}
                <span className="text-[11px] text-silver">تومان</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={chosen.length === 0}
            onClick={() => {
              lastSelected = selected;
              onContinue?.(selected);
            }}
            className="mt-3 flex w-full items-center justify-center gap-1 rounded-2xl bg-brand py-3 text-sm font-black text-white transition active:scale-[0.98] disabled:opacity-40"
          >
            ادامه
            <ChevronLeft size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

// کارت هر استعلام
function InquiryCard({
  item,
  active,
  onToggle,
}: {
  item: InquiryItem;
  active: boolean;
  onToggle: () => void;
}) {
  const [open, setOpen] = useState(false);
  const Icon = item.icon;

  return (
    <div
      className={`surface relative flex flex-col overflow-hidden rounded-3xl transition-all duration-200 ${
        item.wide ? "col-span-2" : ""
      } ${active ? "ring-2 ring-brand" : ""}`}
    >
      {/* آیکن محو پس‌زمینه */}
      <Icon
        aria-hidden
        size={88}
        strokeWidth={1.2}
        className={`pointer-events-none absolute -bottom-4 -left-4 -rotate-12 transition ${
          active ? "text-brand/10" : "text-silver/10"
        }`}
      />

      {/* کل بدنه‌ی کارت نقش چک‌باکس را دارد */}
      <button
        type="button"
        role="checkbox"
        aria-checked={active}
        aria-disabled={item.required}
        onClick={onToggle}
        className="relative flex flex-1 flex-col items-start p-3.5 text-right active:scale-[0.98]"
      >
        <div className="flex w-full items-center justify-between">
          <span
            className={`grid h-10 w-10 place-items-center rounded-2xl transition ${
              active ? "bg-brand text-white" : "bg-brand/10 text-accent"
            }`}
          >
            <Icon size={20} />
          </span>

          {item.required ? (
            <span className="flex items-center gap-1 rounded-full bg-accent px-2 py-1 text-[10px] font-bold text-onaccent">
              <Lock size={11} />
              اجباری
            </span>
          ) : (
            <span
              className={`grid h-6 w-6 place-items-center rounded-full border-2 transition ${
                active ? "border-brand bg-brand text-white" : "border-silver/40"
              }`}
            >
              {active && <Check size={14} strokeWidth={3.5} />}
            </span>
          )}
        </div>

        <span className="mt-3 text-[13px] font-extrabold">{item.title}</span>
        <span className="mt-1 text-[10.5px] leading-5 text-silver">
          {item.desc}
        </span>
        <span className="mt-auto pt-2 text-sm font-black text-accent">
          {money(item.price)}{" "}
          <span className="text-[10px] font-medium">تومان</span>
        </span>
      </button>

      {/* توضیحات طولانی، جمع‌شده و مرتب */}
      {item.details && (
        <div className="relative border-t border-silver/15 px-3.5 py-2.5">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="flex w-full items-center justify-between text-[11px] font-bold text-accent"
          >
            نحوه محاسبه هزینه
            <ChevronDown
              size={16}
              className={`transition ${open ? "rotate-180" : ""}`}
            />
          </button>

          {open && (
            <div className="mt-3">
              {/* مراحل */}
              <ol className="space-y-2">
                {item.details.steps.map((s, i) => (
                  <li
                    key={s.title}
                    className="flex items-center gap-2.5 rounded-2xl bg-brand/10 p-2.5"
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-black text-white">
                      {money(i + 1)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-extrabold">
                        {s.title}
                      </span>
                      <span className="block text-[10px] text-silver">
                        {s.desc}
                      </span>
                    </span>
                    <span className="shrink-0 text-[11px] font-black text-accent">
                      {money(s.price)}
                    </span>
                  </li>
                ))}
              </ol>

              {/* نکته‌ها */}
              <ul className="mt-3 list-disc space-y-1 pr-4 text-[10.5px] leading-5 text-silver">
                {item.details.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
