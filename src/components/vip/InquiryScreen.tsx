"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  Clock,
  Inbox,
  Lock,
  Phone,
  ShieldCheck,
  Smartphone,
  Wallet,
} from "lucide-react";
import { LoginSheet } from "@/src/components/auth/LoginSheet"; // TODO: مسیر واقعی LoginSheet
import { loadSession } from "@/src/lib/session";
import { InquiryId, InquiryItem, inquiryItems } from "./inquiryData";
import { money } from "./utils";
import { faDigits, formatDateTime } from "./vehicleDetail";
import { HISTORY_HOURS, type Report } from "./resultStore";
import { isVerified, saveVerifyItems } from "../verify/verifyApi";

const defaultIds = inquiryItems
  .filter((i) => i.required || i.defaultSelected)
  .map((i) => i.id);

// آخرین انتخاب کاربر؛ با برگشت از مرحله‌ی بعد از بین نمی‌رود
let lastSelected = defaultIds;

type Props = {
  balance?: number; // موجودی کیف پول (تومان)
  onContinue?: (items: InquiryId[]) => void; // رفتن به مرحله‌ی بعد (بعد از احراز هویت)
  onTopUp?: () => void; // رفتن به صفحه‌ی افزایش موجودی
  history?: Report[]; // تاریخچه‌ی استعلامات
  onOpenReport?: (report: Report) => void; // باز کردن گزارش یک استعلام
};

export function InquiryScreen({
  balance = 0,
  onContinue,
  onTopUp,
  history = [],
  onOpenReport,
}: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<InquiryId[]>(lastSelected);
  const [loginOpen, setLoginOpen] = useState(false);

  // مودال شماره تماس: آیتم‌هایی که نیاز به شماره دارند + اکشنی که بعد از تأیید اجرا می‌شود
  const [pendingPhone, setPendingPhone] = useState<{
    items: InquiryItem[];
    confirm: () => void;
  } | null>(null);

  const closePhoneModal = useCallback(() => setPendingPhone(null), []);

  const chosen = inquiryItems.filter((i) => selected.includes(i.id));
  const total = chosen.reduce((sum, i) => sum + i.price, 0);

  const allSelected = selected.length === inquiryItems.length;

  const toggle = (item: InquiryItem) => {
    if (item.required) return; // مورد اجباری قابل حذف نیست

    const isOn = selected.includes(item.id);

    // فعال کردن استعلامی که شماره تماس می‌خواهد → اول مودال
    if (item.needsPhone && !isOn) {
      setPendingPhone({
        items: [item],
        confirm: () => setSelected((prev) => [...prev, item.id]),
      });
      return;
    }

    setSelected((prev) =>
      isOn ? prev.filter((id) => id !== item.id) : [...prev, item.id],
    );
  };

  // انتخاب همه، یا برگشت به فقط موارد اجباری
  const toggleAll = () => {
    const next = inquiryItems
      .filter((i) => !allSelected || i.required)
      .map((i) => i.id);

    // آیتم‌هایی که با «انتخاب همه» تازه اضافه می‌شوند و شماره می‌خواهند
    const newlyAddedPhone = inquiryItems.filter(
      (i) => i.needsPhone && next.includes(i.id) && !selected.includes(i.id),
    );

    if (newlyAddedPhone.length > 0) {
      setPendingPhone({
        items: newlyAddedPhone,
        confirm: () => setSelected(next),
      });
      return;
    }
    setSelected(next);
  };

  // ادامه: لاگین نیست → شیت ورود؛ احراز نشده → /verify؛ احراز شده → مرحله‌ی بعدی استعلام
  const handleContinue = () => {
    lastSelected = selected;

    if (!loadSession().loggedIn) {
      setLoginOpen(true); // بعد از ورود، شیت بسته می‌شود و کاربر همین‌جا می‌ماند
      return;
    }

    saveVerifyItems(selected);

    if (!isVerified()) {
      router.push("/verify");
      return;
    }

    onContinue?.(selected); // همان رفتار اصلی: رفتن به مرحله‌ی بعد در همین صفحه
  };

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
      <HistoryList history={history} onOpen={onOpenReport} />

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
            onClick={handleContinue}
            className="mt-3 flex w-full items-center justify-center gap-1 rounded-2xl bg-brand py-3 text-sm font-black text-white transition active:scale-[0.98] disabled:opacity-40"
          >
            ادامه
            <ChevronLeft size={18} />
          </button>
        </div>
      </div>

      {/* مودال شماره تماس */}
      {pendingPhone && (
        <PhoneRequiredModal
          items={pendingPhone.items}
          onCancel={closePhoneModal}
          onConfirm={() => {
            pendingPhone.confirm();
            setPendingPhone(null);
          }}
        />
      )}

      {/* شیت ورود / ثبت‌نام */}
      <LoginSheet open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  );
}

// حداقل چیزی که از هر گزارش در تاریخچه لازم است؛ Report پروژه با این سازگار است
type HistoryReport = {
  id: string;
  createdAt: string | number | Date;
  nationalCode: string;
  phone?: string;
  items: InquiryId[];
};

const MAX_CHIPS = 3;

// بخش تاریخچه‌ی استعلامات؛ هر کارت با کلیک وارد گزارش می‌شود
function HistoryList<T extends HistoryReport>({
  history = [],
  onOpen,
}: {
  history?: T[];
  onOpen?: (report: T) => void;
}) {
  return (
    <div className="surface mt-4 rounded-3xl p-4">
      <div className="text-center">
        <h2 className="text-sm font-extrabold">تاریخچه استعلامات</h2>
        <span className="mt-0.5 block text-[10px] text-silver">
          {faDigits(HISTORY_HOURS)} ساعت اخیر
        </span>
      </div>

      {history.length === 0 ? (
        <div className="mt-4 flex flex-col items-center p-2 text-center">
          <Inbox size={32} className="text-silver/60" />
          <p className="mt-2 text-xs text-silver">
            هنوز استعلامی انجام نشده است
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {history.map((entry) => {
            const { date, time } = formatDateTime(entry.createdAt);
            const titles = entry.items
              .map((id) => inquiryItems.find((i) => i.id === id)?.title)
              .filter((t): t is string => !!t);
            const extra = titles.length - MAX_CHIPS;

            return (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => onOpen?.(entry)}
                  className="flex w-full items-center gap-3 rounded-2xl bg-brand/10 p-3 text-right transition active:scale-[0.98]"
                >
                  <div className="min-w-0 flex-1">
                    {/* تاریخ و ساعت */}
                    <div className="flex items-center gap-3 text-[10.5px] text-silver">
                      <span className="flex items-center gap-1">
                        <CalendarDays size={13} />
                        {date}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={13} />
                        {time}
                      </span>
                    </div>

                    {/* کد ملی و شماره */}
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      <span className="flex items-center gap-1.5">
                        <span className="text-[10px] text-silver">کد ملی</span>
                        <span dir="ltr" className="text-[13px] font-black">
                          {faDigits(entry.nationalCode)}
                        </span>
                      </span>
                      {entry.phone && (
                        <span className="flex items-center gap-1.5">
                          <Smartphone size={13} className="text-accent" />
                          <span dir="ltr" className="text-[13px] font-black">
                            {faDigits(entry.phone)}
                          </span>
                        </span>
                      )}
                    </div>

                    {/* استعلام‌های انجام‌شده */}
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {titles.slice(0, MAX_CHIPS).map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-bold text-accent"
                        >
                          {t}
                        </span>
                      ))}
                      {extra > 0 && (
                        <span className="rounded-full bg-silver/15 px-2 py-0.5 text-[10px] font-bold text-silver">
                          {faDigits(extra)}+
                        </span>
                      )}
                    </div>
                  </div>

                  <ChevronLeft size={18} className="shrink-0 text-silver" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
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

// مودال هشدار نیاز به شماره تماس (برای یک یا چند استعلام)
function PhoneRequiredModal({
  items,
  onConfirm,
  onCancel,
}: {
  items: InquiryItem[];
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const plural = items.length > 1;

  // همیشه آخرین onCancel را نگه می‌دارد تا افکت دوباره اجرا نشود
  const cancelRef = useRef(onCancel);
  cancelRef.current = onCancel;

  useEffect(() => {
    // برای انیمیشن ورود
    const raf = requestAnimationFrame(() => setVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancelRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="phone-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
    >
      {/* پس‌زمینه */}
      <div
        onClick={onCancel}
        className={`absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* بدنه */}
      <div
        className={`surface relative w-full max-w-sm overflow-hidden rounded-t-[32px] p-6 pt-7 text-center shadow-2xl transition-all duration-300 sm:rounded-[32px] ${
          visible
            ? "translate-y-0 opacity-100"
            : "translate-y-10 opacity-0 sm:scale-95"
        }`}
      >
        {/* دایره‌های تزئینی */}
        <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-brand/10" />
        <div className="pointer-events-none absolute -left-8 top-20 h-20 w-20 rounded-full border-[10px] border-brand/10" />

        {/* آیکن */}
        <div className="relative mx-auto grid h-20 w-20 place-items-center">
          <span className="absolute inset-0 rounded-full bg-brand/10" />
          <span className="absolute inset-2 rounded-full bg-brand/15" />
          <span className="relative grid h-14 w-14 place-items-center rounded-full bg-brand text-white shadow-lg">
            <Phone size={26} />
          </span>
        </div>

        <h3
          id="phone-modal-title"
          className="relative mt-5 text-base font-black"
        >
          {plural
            ? "این استعلام‌ها به شماره تماس نیاز دارند"
            : "این استعلام به شماره تماس نیاز دارد"}
        </h3>
        <p className="relative mt-2 text-xs leading-6 text-silver">
          {plural
            ? "برای انجام این استعلام‌ها"
            : `برای انجام «${items[0].title}»`}
          ، در مرحله‌ی بعد باید شماره تماس را هم وارد کنید.
        </p>

        {/* خلاصه‌ی آیتم‌ها */}
        <ul className="scrollbar-hide relative mt-5 max-h-52 space-y-2 overflow-y-auto text-right">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-2xl bg-brand/10 p-3"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand text-white">
                  <Icon size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-extrabold">
                    {item.title}
                  </div>
                  <div className="text-[10.5px] text-silver">
                    نیازمند شماره تماس
                  </div>
                </div>
                <div className="shrink-0 text-sm font-black text-accent">
                  {money(item.price)}{" "}
                  <span className="text-[10px] font-medium">تومان</span>
                </div>
              </li>
            );
          })}
        </ul>

        {/* دکمه‌ها */}
        <div className="relative mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={onConfirm}
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-brand py-3 text-sm font-black text-white transition active:scale-[0.98]"
          >
            <Check size={16} strokeWidth={3} />
            متوجه شدم، اضافه کن
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="w-full rounded-2xl py-3 text-sm font-bold text-silver transition active:scale-[0.98]"
          >
            انصراف
          </button>
        </div>
      </div>
    </div>
  );
}
