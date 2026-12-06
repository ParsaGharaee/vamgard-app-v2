"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Check, FileText, Lock, TrendingUp } from "lucide-react";
import { Bank } from "@/src/components/ui/Bank";
import { Card } from "@/src/components/ui/Card";
import { Section } from "@/src/components/ui/Section";
import { InfoRow, ServiceHeader } from "@/src/components/services/shared";
import { BANKS } from "@/src/lib/constants/banks";
import { fa } from "@/src/lib/format";
import { loadSession, useSessionListener } from "@/src/lib/session";
import type { Loan } from "../data";
import { CreditGateCard } from "./CreditGateCard";
import { LoanFaq } from "./LoanFaq";
import { getLoanDetail, money } from "./detail-data";

export function LoanDetailScreen({ loan: l }: { loan: Loan }) {
  const d = getLoanDetail(l);
  const [verified, setVerified] = useState(false);
  const [requested, setRequested] = useState(false);
  const gate = useRef<HTMLDivElement>(null);
  const approvalProbability = 78; // Mock

  const probabilityStyle =
    approvalProbability < 50
      ? {
          color: "text-red-500",
          bg: "bg-red-500/10",
          border: "border-red-500/20",
          icon: AlertCircle,
          label: "احتمال دریافت پایین",
        }
      : approvalProbability < 75
        ? {
            color: "text-amber-500",
            bg: "bg-amber-500/10",
            border: "border-amber-500/20",
            icon: TrendingUp,
            label: "احتمال دریافت متوسط",
          }
        : {
            color: "text-emerald-500",
            bg: "bg-emerald-500/10",
            border: "border-emerald-500/20",
            icon: TrendingUp,
            label: "احتمال دریافت بالا",
          };

  useEffect(() => {
    const sync = () => {
      const s = loadSession();
      setVerified(Boolean(s.loggedIn && typeof s.creditScore === "number"));
    };
    sync();
    return useSessionListener(sync);
  }, []);

  const onCta = () => {
    if (!verified)
      gate.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    else setRequested(true);
  };

  return (
    <div className="app-bg relative mx-auto flex h-screen max-w-[430px] flex-col overflow-hidden text-ink sm:shadow-[0_0_60px_rgba(8,123,255,.25)]">
      <ServiceHeader title="جزئیات وام" />

      <main className="flex-1 overflow-y-auto pb-32 no-scrollbar">
        <Card className="mx-4 mt-4 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Bank k={l.bank} size={52} />
              <div className="text-right">
                <div className="text-lg font-extrabold">{l.t}</div>
                <div className="text-xs text-silver">
                  بانک {BANKS[l.bank].n} · {l.cat}
                </div>
              </div>
            </div>
            <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-onaccent">
              ٪ {fa(l.r)} سالانه
            </span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-tile/50 p-3 text-center">
            <div>
              <div className="text-[11px] text-silver">مبلغ</div>
              <div className="mt-1 text-sm font-extrabold">
                {fa(l.a)} میلیون
              </div>
            </div>
            <div>
              <div className="text-[11px] text-silver">مدت</div>
              <div className="mt-1 text-sm font-extrabold">{fa(l.n)} ماه</div>
            </div>
            <div>
              <div className="text-[11px] text-silver">قسط ماهانه</div>
              <div className="mt-1 text-sm font-extrabold">{fa(l.q)}</div>
            </div>
          </div>

          {/* نوار پیش‌بینی دریافت وام فقط پس از اعتبارسنجی نمایش داده می‌شود */}
          {verified ? (
            <>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-silver">احتمال تأیید برای شما</span>
                <span className="font-bold text-accent">٪ {fa(l.ok)}</span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-tile">
                <div
                  style={{ width: `${l.ok}%` }}
                  className="h-full rounded-full bg-linear-to-l from-brand to-accent"
                />
              </div>
            </>
          ) : (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-brand/20 bg-brand/5 p-3 text-right">
              <div className="flex items-center gap-2 text-[11px] leading-5 text-silver">
                <Lock size={14} className="shrink-0 text-brand" />
                <span>
                  با انجام اعتبارسنجی بانکی، درصد شانس دریافت این وام برای شما
                  محاسبه می‌شود.
                </span>
              </div>
              <Link
                href="/profile/credit"
                className="shrink-0 rounded-xl bg-brand px-3 py-1.5 text-[11px] font-extrabold text-white"
              >
                اعتبارسنجی
              </Link>
            </div>
          )}
        </Card>

        <div ref={gate} className="scroll-mt-24">
          <Section title="مرحله اول: اعتبارسنجی" />
          <CreditGateCard
            bankName={BANKS[l.bank].n}
            verified={verified}
            onComplete={() => setVerified(true)}
          />
        </div>

        <Section title="مراحل دریافت وام" />
        <Card className="mx-4 p-4">
          {d.steps.map((s, i) => {
            const done = i === 0 && verified;
            return (
              <div key={s.t} className="relative flex gap-3 pb-5 last:pb-0">
                {i !== d.steps.length - 1 && (
                  <span className="absolute right-[13px] top-7 h-[calc(100%-1.75rem)] w-px bg-line/15" />
                )}
                <span
                  className={`relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-bold ${done ? "bg-emerald-500 text-white" : i === 0 ? "bg-brand text-white ring-4 ring-brand/20" : "bg-tile text-silver"}`}
                >
                  {done ? <Check size={14} /> : fa(i + 1)}
                </span>
                <div className="text-right">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    {s.t}
                    {s.required && !done && (
                      <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-500">
                        الزامی
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-silver">{s.s}</div>
                </div>
              </div>
            );
          })}
        </Card>

        <Section title="شرایط وام" />
        <Card className="mx-4 px-4">
          {d.conditions.map((c) => (
            <InfoRow key={c.label} label={c.label} value={c.value} />
          ))}
        </Card>

        <Section title="محاسبه‌ی بازپرداخت" />
        <Card className="mx-4 px-4">
          <InfoRow label="قسط ماهانه" value={`${money(d.monthly)} تومان`} />
          <InfoRow label="مجموع بازپرداخت" value={`${money(d.total)} تومان`} />
          <InfoRow
            label="مجموع سود و کارمزد"
            value={`${money(d.interest)} تومان`}
          />
        </Card>

        <Section title="مدارک لازم" />
        <Card className="mx-4 space-y-3 p-4">
          {d.docs.map((doc) => (
            <div key={doc} className="flex items-center gap-2.5 text-sm">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand/10 text-brand">
                <FileText size={15} />
              </span>
              {doc}
            </div>
          ))}
        </Card>

        <Section title="درباره‌ی این وام" />
        <Card className="mx-4 p-4">
          <p className="text-right text-sm leading-7 text-silver">{d.about}</p>
        </Card>

        <Section title="سوالات متداول" />
        <LoanFaq items={d.faq} />
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[430px] border-t border-line/10 bg-bg/90 p-4 backdrop-blur-xl">
        {!verified ? (
          <Link
            href="/services/credit-assessment"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3.5 text-sm font-bold text-white transition-colors hover:bg-brand/90"
          >
            <Lock size={16} />
            ابتدا اعتبارسنجی کن
          </Link>
        ) : (
          <div
            className={`flex items-center justify-between rounded-2xl border p-3.5 ${probabilityStyle.bg} ${probabilityStyle.border}`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`flex size-10 items-center justify-center rounded-xl ${probabilityStyle.bg}`}
              >
                <probabilityStyle.icon
                  size={20}
                  className={probabilityStyle.color}
                />
              </div>

              <div>
                <p className="text-xs font-semibold text-muted">
                  احتمال دریافت وام با رتبه شما
                </p>
                <p
                  className={`mt-1 text-xs font-bold ${probabilityStyle.color}`}
                >
                  {probabilityStyle.label}
                </p>
              </div>
            </div>

            <div className="flex items-baseline gap-0.5">
              <span
                className={`text-2xl font-black tabular-nums ${probabilityStyle.color}`}
              >
                {approvalProbability}
              </span>
              <span className={`text-sm font-bold ${probabilityStyle.color}`}>
                ٪
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
