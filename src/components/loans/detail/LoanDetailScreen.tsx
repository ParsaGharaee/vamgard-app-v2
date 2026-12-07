"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, FileText, Lock } from "lucide-react";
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

type LoanDetailData = ReturnType<typeof getLoanDetail>;

const API_ROOT = (process.env.NEXT_PUBLIC_VAMGARD_API || "https://vamgard.org").replace(/\/$/, "");

function stripHtml(s: string): string {
  return s.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function toRows(input: unknown): string[] {
  if (!input) return [];
  if (Array.isArray(input)) return input.map((x) => String(x).trim()).filter(Boolean);
  return String(input)
    .split(/\r?\n|•|-|،|;|,/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function toFaq(input: unknown): { q: string; a: string }[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((x: any) => ({
      q: String(x?.q ?? x?.question ?? x?.title ?? "").trim(),
      a: String(x?.a ?? x?.answer ?? x?.content ?? "").trim(),
    }))
    .filter((x) => x.q && x.a);
}

function extractItemsFromSectionHtml(html: string, titleKeywords: string[]): string[] {
  if (!html || typeof window === "undefined") return [];
  try {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const headings = Array.from(doc.querySelectorAll("h1,h2,h3,h4,strong,b,p,div,span"));
    const keywordMatch = (s: string) => titleKeywords.some((k) => s.includes(k));

    for (const el of headings) {
      const t = (el.textContent || "").trim();
      if (!t || !keywordMatch(t)) continue;

      const container = el.closest("section,article,div") || el.parentElement;
      const listNodes = Array.from((container || doc).querySelectorAll("ul li, ol li"));
      if (listNodes.length > 0) {
        const items = listNodes.map((x) => (x.textContent || "").trim()).filter(Boolean);
        if (items.length > 0) return items;
      }
    }
  } catch {
    return [];
  }
  return [];
}

function normalizeLoanFromApi(raw: any, current: Loan): Loan {
  const maxAmount = Number(
    raw?.maxAmount ?? raw?.MaxAmount ?? current.a * 1_000_000,
  );
  const rate = Number(raw?.interestRate ?? raw?.InterestRate ?? current.r);
  const months = Math.max(
    1,
    Number(raw?.repaymentMonths ?? raw?.RepaymentMonths ?? current.n) || current.n,
  );
  const monthly = Math.max(1, Math.round((maxAmount * (1 + rate / 100)) / months));
  const bankObj = raw?.bank ?? raw?.Bank ?? {};
  const typeObj = raw?.loanType ?? raw?.LoanType ?? {};
  const bankSlug = String(bankObj?.slug ?? bankObj?.Slug ?? "").trim();
  const bankName = String(bankObj?.name ?? bankObj?.Name ?? current.bankName ?? "");
  const logoUrl = String(bankObj?.logoUrl ?? bankObj?.LogoUrl ?? current.logoUrl ?? "");
  const absoluteLogo = logoUrl
    ? /^https?:\/\//i.test(logoUrl)
      ? logoUrl
      : `${API_ROOT}${logoUrl.startsWith("/") ? logoUrl : `/${logoUrl}`}`
    : current.logoUrl;

  let bank = current.bank;
  if (bankSlug && bankSlug in BANKS) bank = bankSlug as Loan["bank"];
  else {
    const mapped = bankSlug.toLowerCase().replace(/[\s_]+/g, "-");
    if (mapped.includes("saderat")) bank = "saderat";
    else if (mapped.includes("melli")) bank = "melli";
    else if (mapped.includes("mellat")) bank = "mellat";
    else if (mapped.includes("maskan")) bank = "maskan";
    else if (mapped.includes("saman")) bank = "saman";
    else if (mapped.includes("tejarat")) bank = "tejarat";
    else if (mapped.includes("pasargad")) bank = "pasargad";
    else if (mapped.includes("mehr")) bank = "mehr";
  }

  return {
    ...current,
    id: String(raw?.slug ?? raw?.Slug ?? raw?.id ?? raw?.Id ?? current.id),
    t: String(raw?.title ?? raw?.Title ?? current.t),
    bank,
    bankName: bankName || current.bankName,
    logoUrl: absoluteLogo,
    cat: String(typeObj?.name ?? typeObj?.Name ?? current.cat),
    a: Math.max(0, Math.round(maxAmount / 1_000_000)),
    r: Math.max(0, rate),
    n: months,
    q: monthly.toLocaleString("en-US"),
    shortDescription: String(
      raw?.shortDescription ?? raw?.ShortDescription ?? current.shortDescription ?? "",
    ).trim() || current.shortDescription,
  };
}

function detailFromApi(raw: any, fallback: LoanDetailData): LoanDetailData {
  const fullHtml = String(raw?.fullDescription ?? raw?.FullDescription ?? "");
  const analysisHtml = String(raw?.analysisContent ?? raw?.AnalysisContent ?? "");
  const aboutText = stripHtml(
    String(
      fullHtml ||
        raw?.shortDescription ||
        raw?.ShortDescription ||
        analysisHtml ||
        fallback.about,
    ),
  );

  let parsedReq: any = null;
  const req = raw?.requirements ?? raw?.Requirements;
  if (typeof req === "string") {
    const t = req.trim();
    if (t.startsWith("{") || t.startsWith("[")) {
      try {
        parsedReq = JSON.parse(t);
      } catch {
        parsedReq = null;
      }
    }
  }

  const reqRows = toRows(req);
  const docs = toRows(parsedReq?.docs ?? parsedReq?.documents);
  const stepsRows = toRows(parsedReq?.steps);
  const conditionsRows = toRows(parsedReq?.conditions);

  const htmlDocs =
    extractItemsFromSectionHtml(fullHtml, ["مدارک", "مدارک لازم"]) ||
    extractItemsFromSectionHtml(analysisHtml, ["مدارک", "مدارک لازم"]);
  const htmlConditions =
    extractItemsFromSectionHtml(fullHtml, ["شرایط", "شرایط لازم"]) ||
    extractItemsFromSectionHtml(analysisHtml, ["شرایط", "شرایط لازم"]);
  const htmlSteps =
    extractItemsFromSectionHtml(fullHtml, ["مراحل", "نحوه دریافت", "فرایند", "فرآیند"]) ||
    extractItemsFromSectionHtml(analysisHtml, ["مراحل", "نحوه دریافت", "فرایند", "فرآیند"]);

  const finalDocs = docs.length ? docs : htmlDocs.length ? htmlDocs : reqRows;
  const finalConditions = conditionsRows.length ? conditionsRows : htmlConditions.length ? htmlConditions : reqRows;
  const finalSteps = stepsRows.length ? stepsRows : htmlSteps.length ? htmlSteps : [];
  const faq = toFaq(raw?.faq ?? raw?.Faq);

  return {
    ...fallback,
    about: aboutText || fallback.about,
    docs: finalDocs.length ? finalDocs : fallback.docs,
    steps: finalSteps.length
      ? finalSteps.map((s, i) => ({
          t: i === 0 ? "اعتبارسنجی" : `مرحله ${fa(i + 1)}`,
          s,
          required: i === 0,
        }))
      : fallback.steps,
    conditions: finalConditions.length
      ? finalConditions.map((s, i) => ({ label: `شرط ${fa(i + 1)}`, value: s }))
      : fallback.conditions,
    faq: faq.length ? faq : fallback.faq,
  };
}

export function LoanDetailScreen({ loanId, fallbackLoan }: { loanId: string; fallbackLoan?: Loan }) {
  const [l, setLoan] = useState<Loan>(
    fallbackLoan ?? { id: loanId, t: "تسهیلات بانکی", bank: "melli", cat: "شخصی", a: 100, r: 18, n: 24, q: "5,000,000", ok: 70 },
  );
  const [d, setDetail] = useState<LoanDetailData>(getLoanDetail(fallbackLoan ?? { id: loanId, t: "تسهیلات بانکی", bank: "melli", cat: "شخصی", a: 100, r: 18, n: 24, q: "5,000,000", ok: 70 }));
  const [verified, setVerified] = useState(false);
  const [requested, setRequested] = useState(false);
  const gate = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => {
      const s = loadSession();
      setVerified(Boolean(s.loggedIn && typeof s.creditScore === "number"));
    };
    sync();
    return useSessionListener(sync);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_ROOT}/api/v1/loans/${encodeURIComponent(loanId)}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !data) return;

        setLoan((prev) => normalizeLoanFromApi(data, prev));
        setDetail((prev) => detailFromApi(data, prev));
      } catch {
        /* keep fallback */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loanId]);

  const onCta = () => {
    if (!verified) gate.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    else setRequested(true);
  };

  return (
    <div className="app-bg relative mx-auto flex h-screen max-w-[430px] flex-col overflow-hidden text-ink sm:shadow-[0_0_60px_rgba(8,123,255,.25)]">
      <ServiceHeader title="جزئیات وام" />

      <main className="flex-1 overflow-y-auto pb-32 no-scrollbar">
        <Card className="mx-4 mt-4 p-4">
          <div className="flex items-center justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <Bank k={l.bank} size={52} logoUrl={l.logoUrl} name={l.bankName} />
              <div className="min-w-0 text-right">
                <div className="text-lg font-extrabold leading-7">{l.t}</div>
                <div className="text-xs text-silver">
                  {l.bankName || BANKS[l.bank]?.n || "بانک"} · {l.cat}
                </div>
              </div>
            </div>
            <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-onaccent">٪ {fa(l.r)} سالانه</span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-tile/50 p-3 text-center">
            <div><div className="text-[11px] text-silver">مبلغ</div><div className="mt-1 text-sm font-extrabold">{fa(l.a)} میلیون</div></div>
            <div><div className="text-[11px] text-silver">مدت</div><div className="mt-1 text-sm font-extrabold">{fa(l.n)} ماه</div></div>
            <div><div className="text-[11px] text-silver">قسط ماهانه</div><div className="mt-1 text-sm font-extrabold">{fa(l.q)}</div></div>
          </div>

          {/* نوار پیش‌بینی دریافت وام فقط پس از اعتبارسنجی نمایش داده می‌شود */}
          {verified ? (
            <>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-silver">احتمال تأیید برای شما</span>
                <span className="font-bold text-accent">٪ {fa(l.ok)}</span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-tile">
                <div style={{ width: `${l.ok}%` }} className="h-full rounded-full bg-linear-to-l from-brand to-accent" />
              </div>
            </>
          ) : (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-brand/20 bg-brand/5 p-3 text-right">
              <div className="flex items-center gap-2 text-[11px] leading-5 text-silver">
                <Lock size={14} className="shrink-0 text-brand" />
                <span>با انجام اعتبارسنجی بانکی، شاخص تطابق اعتباری شما برای این درخواست نمایش داده می‌شود.</span>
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
          <CreditGateCard bankName={BANKS[l.bank].n} verified={verified} onComplete={() => setVerified(true)} />
        </div>

        <Section title="شرایط وام" />
        <Card className="mx-4 px-4">
          {d.conditions.map((c) => <InfoRow key={c.label} label={c.label} value={c.value} />)}
        </Card>

        <Section title="محاسبه‌ی بازپرداخت" />
        <Card className="mx-4 px-4">
          <InfoRow label="قسط ماهانه" value={`${money(d.monthly)} تومان`} />
          <InfoRow label="مجموع بازپرداخت" value={`${money(d.total)} تومان`} />
          <InfoRow label="مجموع سود و کارمزد" value={`${money(d.interest)} تومان`} />
        </Card>

        <Section title="مدارک لازم" />
        <Card className="mx-4 space-y-3 p-4">
          {d.docs.map((doc) => (
            <div key={doc} className="flex items-center gap-2.5 text-sm">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand/10 text-brand"><FileText size={15} /></span>
              {doc}
            </div>
          ))}
        </Card>

        <Section title="درباره‌ی این وام" />
        <Card className="mx-4 p-4"><p className="text-right text-sm leading-7 text-silver">{d.about}</p></Card>

        <Section title="سوالات متداول" />
        <LoanFaq items={d.faq} />
      </main>

      <div className="fixed max-w-[430px] mx-auto inset-x-0 bottom-0 z-30 border-t border-line/10 bg-bg/90 p-4 backdrop-blur-xl">
        <button
          onClick={onCta}
          disabled={requested}
          className={`flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold text-white transition-colors ${requested ? "bg-emerald-500" : verified ? "bg-brand" : "bg-brand/90"}`}
        >
          {requested ? <><Check size={18} />درخواست ثبت شد</> : verified ? "ثبت درخواست وام" : <><Lock size={16} />ابتدا اعتبارسنجی کن</>}
        </button>
        {!verified && (
          <Link href="services/credit-assessment" className="mt-2 block text-center text-[11px] font-bold text-accent">
            انجام اعتبارسنجی بانکی
          </Link>
        )}
      </div>
    </div>
  );
}