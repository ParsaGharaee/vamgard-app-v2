// src/components/services/AuthRequiredModal.tsx
"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Clock, ShieldCheck } from "lucide-react";

export type AuthModalVariant = "required" | "pending";

type Props = {
  open: boolean;
  variant: AuthModalVariant;
  serviceName: string;
  onConfirm: () => void; // required: رفتن به احراز | pending: ارتباط با پشتیبانی
  onClose: () => void; // required: انصراف | pending: باشه
};

const CONTENT = {
  required: {
    title: "نیاز به احراز هویت",
    Icon: ShieldCheck,
    iconClass: "bg-brand/10 text-brand",
    cancel: "انصراف",
    confirm: "احراز هویت",
  },
  pending: {
    title: "در انتظار تأیید کارشناس",
    Icon: Clock,
    iconClass: "bg-amber-500/10 text-amber-500",
    cancel: "باشه",
    confirm: "ارتباط با پشتیبانی",
  },
} as const;

export function AuthRequiredModal({
  open,
  variant,
  serviceName,
  onConfirm,
  onClose,
}: Props) {
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const c = CONTENT[variant];

  return createPortal(
    <div dir="rtl" className="fixed inset-0 z-50 flex items-end justify-center">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-200"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative w-full max-w-[430px] rounded-t-3xl bg-bg px-5 pb-6 animate-in slide-in-from-bottom duration-300"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line/20" />

        <div className="flex flex-col items-center pt-6 text-center">
          <div
            className={`grid h-16 w-16 place-items-center rounded-full ${c.iconClass}`}
          >
            <c.Icon size={32} strokeWidth={2} />
          </div>

          <h3
            id="auth-modal-title"
            className="mt-4 text-[16px] font-extrabold text-ink"
          >
            {c.title}
          </h3>

          {variant === "required" ? (
            <p className="mt-2 max-w-[300px] text-[12px] leading-6 text-silver">
              برای استفاده از خدمت <b className="text-ink">{serviceName}</b>{" "}
              ابتدا باید هویتت تأیید بشه. این کار فقط یک بار و در چند دقیقه
              انجام می‌شه.
            </p>
          ) : (
            <p className="mt-2 max-w-[300px] text-[12px] leading-6 text-silver">
              مدارک احراز هویتت دریافت شده و در حال بررسی توسط کارشناس است. بعد
              از تأیید می‌تونی از خدمت <b className="text-ink">{serviceName}</b>{" "}
              استفاده کنی.
            </p>
          )}
        </div>

        <div className="mt-6 grid grid-cols-[1fr_1.6fr] gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="surface h-12 rounded-2xl text-[13px] font-extrabold text-ink transition-transform active:scale-[0.97]"
          >
            {c.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-12 rounded-2xl bg-brand text-[14px] font-extrabold text-white transition-transform active:scale-[0.97]"
          >
            {c.confirm}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
