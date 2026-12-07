"use client";
import { useEffect, useMemo, useState } from "react";

import { LoanCard } from "./LoanCard";
import { loanCategories, loans as staticLoans, type Loan } from "./data";
import { ScreenProps } from "@/src/types/navigation";
import { TitleBar } from "../layout/TitleBar";
import { brandGradient } from "@/src/lib/styles";
import { Ic, LottieSlot } from "../ui";
import Image from "next/image";
import { BankKey, BANKS } from "@/src/lib/constants/banks";

const API_URL = `${(process.env.NEXT_PUBLIC_VAMGARD_API || "https://vamgard.org").replace(/\/$/, "")}/api/v1/loans`;

const BANK_SLUG_MAP: Record<string, BankKey> = {
  melli: "melli",
  melliiran: "melli",
  maskan: "maskan",
  mellat: "mellat",
  saman: "saman",
  saderat: "saderat",
  pasargad: "pasargad",
  tejarat: "tejarat",
  parsian: "parsian",
  mehr: "mehr",
  mehiran: "mehr",
  post: "post",
  postbank: "post",
  eghtesadnovin: "eghtesadNovin",
  iranzamin: "iranZamin",
};

function toBankKey(slug?: string, name?: string): BankKey {
  const raw = String(slug || "").trim();
  if (raw && raw in BANKS) return raw as BankKey;
  const normalized = raw.toLowerCase().replace(/[\s_-]/g, "");
  if (normalized in BANK_SLUG_MAP) return BANK_SLUG_MAP[normalized];

  const bankName = String(name || "");
  if (bankName.includes("ملی")) return "melli";
  if (bankName.includes("ملت")) return "mellat";
  if (bankName.includes("مسکن")) return "maskan";
  if (bankName.includes("سامان")) return "saman";
  if (bankName.includes("صادرات")) return "saderat";
  if (bankName.includes("پاسارگاد")) return "pasargad";
  if (bankName.includes("اقتصاد")) return "eghtesadNovin";
  if (bankName.includes("مهر")) return "mehr";
  if (bankName.includes("پست")) return "post";
  return "melli";
}

function toCategory(v?: string): string {
  const s = String(v || "");
  if (s.includes("مسکن")) return "مسکن";
  if (s.includes("خودرو")) return "خودرو";
  if (s.includes("کالا")) return "کالا";
  if (s.includes("شخص")) return "شخصی";
  return "شخصی";
}

function toLoanItem(x: any): Loan {
  const maxAmount = Number(x?.MaxAmount ?? x?.maxAmount ?? x?.amount ?? 0);
  const rate = Number(x?.InterestRate ?? x?.interestRate ?? 0);
  const months = Number(x?.RepaymentMonths ?? x?.repaymentMonths ?? 12) || 12;
  const monthly =
    maxAmount > 0
      ? Math.max(1, Math.round((maxAmount * (1 + rate / 100)) / months))
      : 0;

  return {
    id: String(x?.Slug ?? x?.slug ?? x?.Id ?? x?.id ?? ""),
    t: String(x?.Title ?? x?.title ?? "تسهیلات"),
    bank: toBankKey(x?.Bank?.Slug ?? x?.bank, x?.Bank?.Name),
    cat: toCategory(x?.LoanType?.Name ?? x?.cat),
    a: Math.max(1, Math.round(maxAmount / 1_000_000)),
    r: Math.max(0, rate),
    n: Math.max(1, months),
    q: monthly.toLocaleString("en-US"),
    ok: Number(x?.ok ?? 70),
  };
}

export function LoansScreen({ go }: ScreenProps) {
  const [cat, setCat] = useState("همه");
  const [sent, setSent] = useState<string[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiNote, setApiNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {

        const res = await fetch(API_URL, { cache: "no-store" });
        if (!res.ok) throw new Error("status");
        const data = await res.json();
        const items = Array.isArray(data) ? data : (data?.data ?? data?.loans);
        if (!cancelled && Array.isArray(items) && items.length > 0) {
          const mapped = items
            .map(toLoanItem)
            .filter((l) => Boolean(l.id && l.t));
          if (mapped.length > 0) setLoans(mapped);

          setApiNote(null);
        } else {
          setLoans(staticLoans);
          setApiNote("فهرست خالی برگشت — نمایش نسخه آفلاین.");
        }
      } catch {
        if (!cancelled) {
          setLoans(staticLoans);
          setApiNote("فهرست آفلاین — اتصال به vamgard.org برقرار نشد.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const fromData = Array.from(new Set(loans.map((l) => l.cat).filter(Boolean)));
    const merged = ["همه", ...loanCategories.filter((c) => c !== "همه"), ...fromData];
    return Array.from(new Set(merged));
  }, [loans]);

  const shown = loans.filter((l) => cat === "همه" || l.cat === cat);

  return (
    <>
      <TitleBar title="وام‌ها" go={go} />
      <div
        className={`mx-4 mt-5 flex items-center justify-between rounded-3xl ${brandGradient} p-5 shadow-lg shadow-brand/30`}
      >
        <div className="text-right">
          <div className="text-xl font-extrabold leading-8">
            وام مناسبت را پیدا کن
          </div>
          <p className="mt-1 text-xs text-white/85">
            شرایط و اقساط را مقایسه کن و درخواست بده
          </p>
        </div>
        <Image
          src="/icons/loan-icon.png"
          alt=""
          width={100}
          height={100}
          unoptimized
          priority
          className="h-[100px] w-[100px] shrink-0"
        />

      </div>
      <div className="mt-4 pb-3.5 flex gap-2 overflow-x-auto px-4 no-scrollbar">
        {loanCategories.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${cat === c ? "bg-brand text-white" : "surface text-silver"}`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mx-4 mt-4 space-y-3">
        {loading && shown.length === 0 && (
          <div className="surface rounded-2xl p-6 text-center text-xs text-silver">
            در حال بارگذاری وام‌ها...
          </div>
        )}
        {!loading && shown.length === 0 && (
          <div className="surface rounded-2xl p-6 text-center text-xs text-silver">
            وامی در این دسته پیدا نشد.
          </div>
        )}
        {shown.map((l) => (
          <LoanCard
            key={l.id || l.t}
            loan={l}
            requested={sent.includes(l.t)}
            onRequest={() =>
              setSent((s) => (s.includes(l.t) ? s : [...s, l.t]))
            }
          />
        ))}
      </div>
    </>
  );
}
