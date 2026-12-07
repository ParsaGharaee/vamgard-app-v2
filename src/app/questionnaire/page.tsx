"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { ServiceHeader, VamButton } from "@/src/components/services/shared";
import { Card } from "@/src/components/ui/Card";
import { Bank } from "@/src/components/ui";
import { PayOrWalletModal, tryDirectWalletSpend } from "@/src/components/pay/PayOrWalletModal";
import { ServicePriceBar } from "@/src/components/pay/ServicePriceBar";
import { loadSession } from "@/src/lib/session";
import { addServiceHistory } from "@/src/lib/historyStore";
import { fa } from "@/src/lib/format";
import { LoginSheet } from "@/src/components/auth/LoginSheet";
import { getServicePriceToman } from "@/src/lib/servicePricing";
import {
  DISCOVERY_STEPS,
  EMPTY_ANSWERS,
  labelFor,
  type DiscoveryAnswers,
  type DiscoveryStep,
} from "@/src/lib/loanDiscovery/questions";
import { fetchAllSiteLoans, type SiteLoan } from "@/src/lib/loans/api";
import { BANKS } from "@/src/lib/constants/banks";

type Phase = "intro" | "questions" | "review" | "pay" | "result";

function amountRange(bucket: string): { min: number; max: number } {
  switch (bucket) {
    case "under_100":
      return { min: 0, max: 100_000_000 };
    case "100_300":
      return { min: 100_000_000, max: 300_000_000 };
    case "300_500":
      return { min: 300_000_000, max: 500_000_000 };
    case "500_800":
      return { min: 500_000_000, max: 800_000_000 };
    case "over_1000":
      return { min: 1_000_000_000, max: Number.MAX_SAFE_INTEGER };
    default:
      return { min: 0, max: Number.MAX_SAFE_INTEGER };
  }
}

function purposeKeywords(purposes: string[]): string[] {
  const map: Record<string, string[]> = {
    cash: ["نقدی", "ضروری", "فوری", "آزاد"],
    house_buy: ["خرید خانه", "مسکن", "خانه"],
    house_deposit: ["ودیعه", "رهن", "اجاره"],
    house_repair: ["جعاله", "تعمیر", "بازسازی"],
    business: ["کسب", "تولید", "سرمایه در گردش", "اشتغال"],
    marriage_family: ["ازدواج", "فرزند", "فرزندآوری"],
    car: ["خودرو", "اتومبیل", "ماشین"],
    goods: ["کالا", "لوازم", "قسطی"],
  };
  return purposes.flatMap((p) => map[p] || []);
}

function jobKeywords(tags: string[]): string[] {
  const map: Record<string, string[]> = {
    gov_employee: ["کارمند", "دولت", "بانک"],
    retiree: ["بازنشسته", "مستمری"],
    teacher: ["معلم", "فرهنگی", "آموزش"],
    medical: ["پزشک", "درمان", "نظام پزشکی"],
    veteran: ["ایثارگر", "شاهد", "جانباز"],
    support_orgs: ["کمیته امداد", "بهزیستی"],
  };
  return tags.flatMap((t) => map[t] || []);
}

function matchLoans(loans: SiteLoan[], answers: DiscoveryAnswers): SiteLoan[] {
  const { min, max } = amountRange(answers.amountBucket);
  const purposeKw = purposeKeywords(answers.purposes);
  const jobKw = jobKeywords(answers.jobSocialTags);

  const scored = loans.map((loan) => {
    let score = 10;
    const amount = loan.a * 1_000_000;
    if (amount >= min && amount <= max) score += 40;
    else if (amount > 0 && amount <= max * 1.25) score += 15;

    const hay = `${loan.t} ${loan.cat} ${loan.shortDescription || ""}`.toLowerCase();
    for (const kw of purposeKw) {
      if (hay.includes(kw.toLowerCase())) score += 12;
    }
    for (const kw of jobKw) {
      if (hay.includes(kw.toLowerCase())) score += 10;
    }
    if (loan.featured) score += 5;
    if (answers.blocking === "no" && /مسدود|سپرده|بلوکه/.test(hay)) score -= 8;
    if (answers.guarantees.includes("none") && /ضامن|سفته|چک/.test(hay)) score -= 4;
    return { loan, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .filter((x) => x.score >= 20)
    .slice(0, 12)
    .map((x) => ({ ...x.loan, ok: Math.min(99, Math.max(35, x.score)) }));
}

function stepValue(answers: DiscoveryAnswers, step: DiscoveryStep): string | string[] {
  return (answers as any)[step.field];
}

function isStepComplete(answers: DiscoveryAnswers, step: DiscoveryStep): boolean {
  const v = stepValue(answers, step);
  if (step.mode === "multi") return Array.isArray(v) && v.length > 0;
  return typeof v === "string" && v.length > 0;
}

export default function QuestionnairePage() {
  const questionnairePrice = getServicePriceToman("questionnaire");
  const [phase, setPhase] = useState<Phase>("intro");
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<DiscoveryAnswers>({ ...EMPTY_ANSWERS });
  const [needLogin, setNeedLogin] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [matches, setMatches] = useState<SiteLoan[]>([]);
  const [loadingMatch, setLoadingMatch] = useState(false);

  const step = DISCOVERY_STEPS[stepIndex];
  const progress = Math.round(((stepIndex + (phase === "questions" ? 1 : 0)) / DISCOVERY_STEPS.length) * 100);

  const reviewRows = useMemo(() => {
    return DISCOVERY_STEPS.map((s) => {
      const v = stepValue(answers, s);
      const text = Array.isArray(v)
        ? v.map((x) => labelFor(s.field, x)).join(" · ")
        : labelFor(s.field, String(v || ""));
      return { title: s.title, value: text || "—" };
    });
  }, [answers]);

  const setSingle = (field: string, value: string) => {
    setAnswers((a) => ({ ...a, [field]: value }));
  };

  const toggleMulti = (field: string, value: string) => {
    setAnswers((a) => {
      const cur = new Set<string>((a as any)[field] || []);
      if (field === "jobSocialTags" && value === "none") {
        return { ...a, jobSocialTags: cur.has("none") ? [] : ["none"] };
      }
      if (field === "guarantees" && (value === "none" || value === "dont_know")) {
        return { ...a, guarantees: cur.has(value) ? [] : [value] };
      }
      if (cur.has(value)) cur.delete(value);
      else {
        cur.delete("none");
        cur.delete("dont_know");
        cur.add(value);
      }
      return { ...a, [field]: Array.from(cur) };
    });
  };

  const goNext = () => {
    if (stepIndex >= DISCOVERY_STEPS.length - 1) {
      setPhase("review");
      return;
    }
    setStepIndex((i) => i + 1);
  };

  const goPrev = () => {
    if (phase === "review") {
      setPhase("questions");
      setStepIndex(DISCOVERY_STEPS.length - 1);
      return;
    }
    if (stepIndex <= 0) {
      setPhase("intro");
      return;
    }
    setStepIndex((i) => i - 1);
  };

  useEffect(() => {
    if (phase !== "questions" || !step || step.mode !== "single" || !step.autoNext) return;
    if (!isStepComplete(answers, step)) return;
    const t = window.setTimeout(() => goNext(), 220);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, phase, stepIndex]);

  const runMatch = async () => {
    setLoadingMatch(true);
    try {
      const loans = await fetchAllSiteLoans();
      setMatches(matchLoans(loans, answers));
    } catch {
      setMatches([]);
    } finally {
      setLoadingMatch(false);
    }
  };

  const completeQuestionnaire = async () => {
    try {
      localStorage.setItem("vamgard_questionnaire_v1", JSON.stringify(answers));
    } catch {
      /* ignore */
    }
    addServiceHistory({
      serviceId: "questionnaire",
      title: "پرسشنامه کشف وام",
      href: "/questionnaire",
      amountToman: questionnairePrice,
      summary: `${labelFor("purposes", answers.purposes[0] || "")} · ${labelFor("amountBucket", answers.amountBucket)}`,
      rows: reviewRows.map((r) => ({ label: r.title, value: r.value })),
    });
    await runMatch();
    setPhase("result");
  };

  const proceedToPayment = async () => {
    const spent = await tryDirectWalletSpend(questionnairePrice, "پرسشنامه کشف وام");
    if (spent) void completeQuestionnaire();
    else setPayOpen(true);
  };

  const finish = () => {
    if (!loadSession().loggedIn) {
      setNeedLogin(true);
      return;
    }
    void proceedToPayment();
  };

  return (
    <div className="app-bg relative mx-auto flex h-screen max-w-[430px] flex-col overflow-hidden text-ink sm:shadow-[0_0_60px_rgba(8,123,255,.25)]">
      <ServiceHeader title="کشف وام" />

      <main className="flex-1 overflow-y-auto px-4 pb-12 no-scrollbar">
        {phase === "intro" && (
          <Card className="mt-6 space-y-4 p-5">
            <h2 className="text-base font-black leading-8">
              پیدا کردن بهترین وام با چند سؤال ساده
            </h2>
            <p className="text-xs leading-6 text-silver">
              دقیقاً مثل پرسشنامه سایت وام‌گرد (/kashf-vam): ۹ سؤال تک‌انتخابی با رفتن خودکار، بعد ۳ سؤال چندانتخابی، سپس بازبینی و نتیجه.
            </p>
            <div className="space-y-2 text-[11px] leading-5 text-silver">
              <div className="rounded-xl bg-brand/10 px-3 py-2">۱) با زدن روی هر گزینه تک‌انتخابی، خودکار به سؤال بعدی می‌روید.</div>
              <div className="rounded-xl bg-brand/10 px-3 py-2">۲) در ۳ سؤال آخر می‌توانید چند گزینه را هم‌زمان انتخاب کنید.</div>
            </div>
            <VamButton
              onClick={() => {
                setPhase("questions");
                setStepIndex(0);
              }}
            >
              شروع پرسشنامه
            </VamButton>
          </Card>
        )}

        {phase === "questions" && step && (
          <div className="mt-4 space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-silver">
                <span>
                  مرحله {fa(stepIndex + 1)} از {fa(DISCOVERY_STEPS.length)}
                </span>
                <span>{fa(progress)}٪</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-tile">
                <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <Card className="space-y-3 p-4">
              <h2 className="text-sm font-extrabold leading-7">{step.title}</h2>
              {step.hint && <p className="text-[11px] leading-5 text-silver">{step.hint}</p>}

              <div className="space-y-2">
                {step.options.map((opt) => {
                  const selected =
                    step.mode === "multi"
                      ? ((stepValue(answers, step) as string[]) || []).includes(opt.value)
                      : stepValue(answers, step) === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        if (step.mode === "multi") toggleMulti(step.field, opt.value);
                        else setSingle(step.field, opt.value);
                      }}
                      className={`flex w-full items-start gap-3 rounded-2xl border px-3.5 py-3 text-right transition-all ${
                        selected
                          ? "border-brand bg-brand/10"
                          : "border-line/10 bg-tile/40"
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
                          selected ? "border-brand bg-brand text-white" : "border-line/30"
                        }`}
                      >
                        {selected && <Check size={12} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-bold leading-6">{opt.label}</span>
                        {opt.hint && (
                          <span className="mt-0.5 block text-[10.5px] leading-5 text-silver">
                            {opt.hint}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={goPrev}
                  className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-tile py-3 text-xs font-bold"
                >
                  <ChevronRight size={16} />
                  مرحله قبل
                </button>
                {step.mode === "multi" && (
                  <VamButton className="flex-[1.4]" disabled={!isStepComplete(answers, step)} onClick={goNext}>
                    مرحله بعد
                    <ChevronLeft size={16} className="mr-1 inline" />
                  </VamButton>
                )}
              </div>
            </Card>
          </div>
        )}

        {phase === "review" && (
          <Card className="mt-6 space-y-3 p-4">
            <h2 className="text-sm font-extrabold">بازبینی پاسخ‌ها</h2>
            <div className="divide-y divide-line/10">
              {reviewRows.map((row, i) => (
                <div key={i} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0 text-right">
                    <div className="text-[10.5px] text-silver">{row.title}</div>
                    <div className="mt-0.5 text-[12px] font-bold leading-5">{row.value}</div>
                  </div>
                  <button
                    type="button"
                    className="shrink-0 text-[11px] font-bold text-brand"
                    onClick={() => {
                      setPhase("questions");
                      setStepIndex(i);
                    }}
                  >
                    ویرایش
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={goPrev}
                className="flex-1 rounded-xl bg-tile py-3 text-xs font-bold"
              >
                بازگشت
              </button>
              <VamButton className="flex-[1.4]" onClick={() => setPhase("pay")}>
                تأیید و ادامه
              </VamButton>
            </div>
          </Card>
        )}

        {phase === "pay" && (
          <Card className="mt-6 space-y-4 p-4">
            <h2 className="text-sm font-extrabold">آماده دریافت گزارش</h2>
            <p className="text-xs leading-6 text-silver">
              با پرداخت، فهرست وام‌های منطبق با پاسخ‌های شما از دیتای سایت وام‌گرد ساخته می‌شود.
            </p>
            <ServicePriceBar priceToman={questionnairePrice} serviceTitle="پرسشنامه کشف وام" />
            <VamButton onClick={finish}>پرداخت و مشاهده پیشنهادها</VamButton>
            <button
              type="button"
              onClick={() => setPhase("review")}
              className="w-full py-2 text-center text-xs font-bold text-silver"
            >
              بازگشت به بازبینی
            </button>
          </Card>
        )}

        {phase === "result" && (
          <div className="mt-6 space-y-3">
            <Card className="space-y-2 p-4">
              <h2 className="text-sm font-extrabold text-emerald-500">گزارش کشف وام آماده است</h2>
              <p className="text-xs leading-6 text-silver">
                {loadingMatch
                  ? "در حال تطبیق با وام‌های زنده وام‌گرد..."
                  : `${fa(matches.length)} وام متناسب با پاسخ‌های شما پیدا شد.`}
              </p>
            </Card>

            {matches.map((loan) => (
              <Link
                key={loan.id}
                href={`/loans/${encodeURIComponent(loan.id)}`}
                className="surface block rounded-2xl p-3.5"
              >
                <div className="flex items-start gap-3">
                  <Bank k={loan.bank} size={44} logoUrl={loan.logoUrl} name={loan.bankName} />
                  <div className="min-w-0 flex-1 text-right">
                    <div className="line-clamp-2 text-[13px] font-extrabold leading-5">{loan.t}</div>
                    <div className="mt-1 text-[10.5px] text-silver">
                      {loan.bankName || BANKS[loan.bank]?.n} · ٪{fa(loan.r)} · تا {fa(loan.a)} میلیون
                    </div>
                  </div>
                  <span className="shrink-0 rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-bold text-onaccent">
                    ٪{fa(loan.ok)}
                  </span>
                </div>
              </Link>
            ))}

            {!loadingMatch && matches.length === 0 && (
              <Card className="p-4 text-center text-xs text-silver">
                مورد دقیقی پیدا نشد. از فهرست کامل وام‌ها ادامه دهید.
              </Card>
            )}

            <Link
              href="/"
              className="block w-full rounded-xl bg-tile py-3 text-center text-xs font-bold"
            >
              بازگشت به خانه
            </Link>
          </div>
        )}
      </main>

      <LoginSheet
        open={needLogin}
        onClose={() => setNeedLogin(false)}
        required
        onSuccess={() => {
          setNeedLogin(false);
          void proceedToPayment();
        }}
      />
      <PayOrWalletModal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        amountToman={questionnairePrice}
        serviceTitle="پرسشنامه کشف وام"
        onPaid={() => {
          setPayOpen(false);
          void completeQuestionnaire();
        }}
      />
    </div>
  );
}
