// src/components/ehraz/Dropdown.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export type Option = { value: string; label: string };

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder: string;
  title: string;
  invalid?: boolean;
};

export function Dropdown({
  value,
  onChange,
  options,
  placeholder,
  title,
  invalid,
}: Props) {
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);

    // اسکرول تا آیتم انتخاب‌شده
    const raf = requestAnimationFrame(() => {
      const list = listRef.current;
      const el = list?.querySelector<HTMLElement>('[data-selected="true"]');
      if (list && el) {
        list.scrollTop =
          el.offsetTop - list.clientHeight / 2 + el.clientHeight / 2;
      }
    });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`surface flex h-12 w-full items-center justify-between gap-1 rounded-2xl px-3 text-[13px] font-bold transition-[transform,border-color] active:scale-[0.97] ${
          invalid ? "border-red-500/50" : ""
        } ${open ? "border-brand/50" : ""}`}
      >
        <span className={`truncate ${selected ? "text-ink" : "text-silver"}`}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-silver transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* پورتال: چون والدهای دارای animate-in باعث خراب شدن fixed می‌شن */}
      {open &&
        createPortal(
          <div
            dir="rtl"
            className="fixed inset-0 z-50 flex items-end justify-center"
          >
            <div
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-200"
            />

            <div className="relative flex max-h-[70dvh] w-full max-w-[430px] flex-col rounded-t-3xl bg-bg pb-4 animate-in slide-in-from-bottom duration-300">
              <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-line/20" />
              <h3 className="shrink-0 px-5 pb-3 pt-4 text-[14px] font-extrabold text-ink">
                {title}
              </h3>

              <div
                ref={listRef}
                role="listbox"
                className="no-scrollbar relative flex-1 overflow-y-auto overscroll-contain px-3"
              >
                {options.map((o) => {
                  const active = o.value === value;
                  return (
                    <button
                      key={o.value}
                      type="button"
                      role="option"
                      aria-selected={active}
                      data-selected={active}
                      onClick={() => {
                        onChange(o.value);
                        setOpen(false);
                      }}
                      className={`flex h-12 w-full items-center justify-between rounded-xl px-4 text-[13px] font-bold transition-colors active:scale-[0.98] ${
                        active
                          ? "bg-brand/10 text-brand"
                          : "text-ink hover:bg-tile"
                      }`}
                    >
                      {o.label}
                      {active && <Check size={16} strokeWidth={2.6} />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
