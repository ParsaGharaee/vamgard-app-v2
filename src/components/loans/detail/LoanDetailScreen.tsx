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

type LoanDetailData = ReturnType<typeof getLoanDetail> & {
  /** Sanitized fullDescription HTML from vamgard.org when available */
  aboutHtml?: string;
};

const API_ROOT = (process.env.NEXT_PUBLIC_VAMGARD_API || "https://vamgard.org").replace(/\/$/, "");

function stripHtml(s: string): string {
  return s
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function looksLikeHtml(input: unknown): boolean {
  if (typeof input !== "string") return false;
  return /<\/?[a-z][\s\S]*>/i.test(input.trim());
}

/** Plain-text rows only — never shred HTML/CSS into fake list items. */
function toRows(input: unknown): string[] {
  if (!input) return [];
  if (Array.isArray(input)) {
    return input
      .map((x) => stripHtml(String(x)))
      .map((x) => x.trim())
      .filter((x) => x.length > 1);
  }
  if (looksLikeHtml(input)) return [];
  return String(input)
    .split(/\r?\n|•|؛/)
    .map((x) => x.trim())
    .filter((x) => x.length > 1 && !/^[-–,،;]+$/.test(x));
}

function toFaq(input: unknown): { q: string; a: string }[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((x: any) => ({
      q: String(x?.q ?? x?.question ?? x?.title ?? "").trim(),
      a: stripHtml(String(x?.a ?? x?.answer ?? x?.content ?? "")).trim(),
    }))
    .filter((x) => x.q && x.a);
}

function cleanListItem(text: string): string {
  return text
    .replace(/^[\s\u00a0•\-–—*✅❌☑️✔️➤●]+/u, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Drop CSS/HTML shreds and other non-content rows. */
function isUsefulItem(text: string): boolean {
  const s = text.trim();
  if (s.length < 10 || s.length > 600) return false;
  if (/^(font|family|line|height|color|max|width|box|sizing|style|section|div|margin|padding|border|background|linear)/i.test(s)) {
    return false;
  }
  if (/[{}<>]|style\s*=|linear-gradient|:root|!important/i.test(s)) return false;
  if (/#(?:[0-9a-f]{3,8})\b/i.test(s) && /px|em|rem|%/i.test(s)) return false;
  // Mostly Latin CSS tokens
  const latin = (s.match(/[A-Za-z]/g) || []).length;
  const persian = (s.match(/[\u0600-\u06FF]/g) || []).length;
  if (latin > 12 && persian < 3) return false;
  return true;
}

function uniqUseful(items: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of items) {
    const s = cleanListItem(raw);
    if (!isUsefulItem(s)) continue;
    const key = s.replace(/\s+/g, " ");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

function parseHtmlDocument(html: string): Document | null {
  if (!html || typeof window === "undefined") return null;
  try {
    return new DOMParser().parseFromString(html, "text/html");
  } catch {
    return null;
  }
}

function isAfter(a: Node, b: Node): boolean {
  return !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

type HtmlSectionKind = "docs" | "conditions" | "steps" | "mixed" | "other";
type HtmlSection = { title: string; kind: HtmlSectionKind; items: string[] };

function classifyHeading(title: string): HtmlSectionKind {
  const t = title.replace(/\s+/g, " ").trim();
  if (!t) return "other";
  const hasDoc = /مدارک|اسناد/.test(t);
  const hasCond =
    /شرایط|واجد|نمی\s*توانند|صلاحیت|مخاطب|تضامین|ضمانت|هویت|سیم.?کارت/.test(t) &&
    !/^مدارک/.test(t);
  const hasStep = /مراحل|نحوه دریافت|نحوه ثبت|فرایند|فرآیند|ثبت.?نام/.test(t);
  // "شرایط و مدارک" / "مدارک و شرایط" → wait for specific child headings
  if (hasDoc && /شرایط/.test(t)) return "mixed";
  if (hasDoc) return "docs";
  if (hasCond) return "conditions";
  if (hasStep) return "steps";
  return "other";
}

function extractAllListItems(html: string): string[] {
  if (!html) return [];
  const doc = parseHtmlDocument(html);
  if (doc) {
    return uniqUseful(
      Array.from(doc.querySelectorAll("ul li, ol li")).map((x) => x.textContent || ""),
    );
  }
  const items: string[] = [];
  const re = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) items.push(stripHtml(m[1]));
  return uniqUseful(items);
}

/** Split requirements HTML into heading-scoped list sections (not the whole page). */
function splitHtmlSections(html: string): HtmlSection[] {
  if (!html) return [];
  const doc = parseHtmlDocument(html);
  if (doc) {
    const headings = Array.from(doc.querySelectorAll("h1,h2,h3,h4"));
    const allLis = Array.from(doc.querySelectorAll("ul li, ol li"));
    if (headings.length === 0) {
      return [
        {
          title: "",
          kind: "other",
          items: uniqUseful(allLis.map((x) => x.textContent || "")),
        },
      ];
    }

    return headings.map((h, i) => {
      const title = cleanListItem(h.textContent || "");
      const next = headings[i + 1] || null;
      const items = uniqUseful(
        allLis
          .filter((li) => {
            if (!isAfter(h, li) && !h.contains(li)) return false;
            if (next && !isAfter(li, next)) return false;
            return true;
          })
          .map((li) => li.textContent || ""),
      );
      return { title, kind: classifyHeading(title), items };
    });
  }

  // Regex fallback: cut from each heading to the next.
  const parts: HtmlSection[] = [];
  const headingRe = /<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
  const matches = Array.from(html.matchAll(headingRe));
  if (matches.length === 0) {
    return [{ title: "", kind: "other", items: extractAllListItems(html) }];
  }
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const title = cleanListItem(stripHtml(m[2] || ""));
    const start = m.index ?? 0;
    const end = i + 1 < matches.length ? (matches[i + 1].index ?? html.length) : html.length;
    const chunk = html.slice(start, end);
    const items: string[] = [];
    const liRe = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
    let lm: RegExpExecArray | null;
    while ((lm = liRe.exec(chunk))) items.push(stripHtml(lm[1]));
    parts.push({ title, kind: classifyHeading(title), items: uniqUseful(items) });
  }
  return parts;
}

function pickSections(
  sections: HtmlSection[],
  kind: Exclude<HtmlSectionKind, "mixed" | "other">,
): string[] {
  return uniqUseful(sections.filter((s) => s.kind === kind).flatMap((s) => s.items));
}

/**
 * Parse site HTML into separate شرایط / مدارک / مراحل lists.
 * Never reuse the same list for both شرایط and مدارک.
 */
function extractLoanRequirementLists(html: string): {
  conditions: string[];
  docs: string[];
  steps: string[];
} {
  if (!html) return { conditions: [], docs: [], steps: [] };
  const sections = splitHtmlSections(html);
  const docs = pickSections(sections, "docs");
  const steps = pickSections(sections, "steps");
  let conditions = pickSections(sections, "conditions");

  // No explicit شرایط heading (e.g. bare <ul>) → use unclassified lists once.
  if (conditions.length === 0) {
    const loose = uniqUseful(
      sections
        .filter((s) => s.kind === "other" || s.kind === "mixed")
        .flatMap((s) => s.items),
    );
    // Prefer loose items that are not already claimed as docs.
    const docSet = new Set(docs);
    conditions = loose.filter((x) => !docSet.has(x));
    if (conditions.length === 0 && docs.length === 0) {
      conditions = extractAllListItems(html);
    }
  }

  // If a parser glitch made docs identical to conditions, keep شرایط only.
  if (
    docs.length > 0 &&
    conditions.length > 0 &&
    docs.length === conditions.length &&
    docs.every((d, i) => d === conditions[i])
  ) {
    return { conditions, docs: [], steps };
  }

  // Remove overlap: an item shown under مدارک should not also fill شرایط.
  if (docs.length && conditions.length) {
    const docSet = new Set(docs);
    const filtered = conditions.filter((c) => !docSet.has(c));
    if (filtered.length) conditions = filtered;
  }

  return { conditions, docs, steps };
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

function firstNonEmpty(...lists: string[][]): string[] {
  for (const list of lists) {
    if (list.length > 0) return list;
  }
  return [];
}

/** Keep site article markup safe for in-app rendering (no scripts/handlers/inline CSS noise). */
function sanitizeLoanHtml(html: string): string {
  if (!html || !looksLikeHtml(html)) return "";
  const doc = parseHtmlDocument(html);
  if (!doc) {
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/\son\w+="[^"]*"/gi, "")
      .replace(/\son\w+='[^']*'/gi, "");
  }

  doc.querySelectorAll("script,style,iframe,object,embed,form,input,button,svg").forEach((el) => el.remove());
  doc.querySelectorAll("*").forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on") || name === "style" || name === "class" || name.startsWith("data-")) {
        el.removeAttribute(attr.name);
      }
    }
    if (el.tagName === "A") {
      const href = el.getAttribute("href") || "";
      if (href.startsWith("/")) el.setAttribute("href", `${API_ROOT}${href}`);
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
    }
    if (el.tagName === "IMG") {
      const src = el.getAttribute("src") || "";
      if (src.startsWith("/")) el.setAttribute("src", `${API_ROOT}${src}`);
    }
  });
  return (doc.body?.innerHTML || "").trim();
}

/** Plain intro for fallback / preview: shortDescription, else first solid paragraphs of the article. */
function buildAboutPlain(shortDesc: string, fullHtml: string, analysisHtml: string, fallback: string): string {
  const short = stripHtml(shortDesc);
  const doc = parseHtmlDocument(fullHtml);
  if (doc) {
    const chunks: string[] = [];
    for (const el of Array.from(doc.querySelectorAll("p, li"))) {
      const t = cleanListItem(el.textContent || "");
      if (!isUsefulItem(t) || t.length < 40) continue;
      chunks.push(t);
      if (chunks.join(" ").length > 900) break;
    }
    if (chunks.length) {
      // Prefer short blurb first when it adds a clean summary, then article paras.
      if (short && !chunks[0].includes(short.slice(0, 40))) {
        return [short, ...chunks].join("\n\n");
      }
      return chunks.join("\n\n");
    }
  }
  const fullPlain = stripHtml(fullHtml);
  if (fullPlain.length > 80) return fullPlain;
  if (short) return short;
  const analysisPlain = stripHtml(analysisHtml);
  if (analysisPlain.length > 80) return analysisPlain;
  return fallback;
}

function detailFromApi(raw: any, fallback: LoanDetailData): LoanDetailData {
  const fullHtml = String(raw?.fullDescription ?? raw?.FullDescription ?? "");
  const analysisHtml = String(raw?.analysisContent ?? raw?.AnalysisContent ?? "");
  const shortDesc = String(raw?.shortDescription ?? raw?.ShortDescription ?? "");
  const aboutHtml = sanitizeLoanHtml(fullHtml) || sanitizeLoanHtml(analysisHtml) || undefined;
  const aboutText = buildAboutPlain(shortDesc, fullHtml, analysisHtml, fallback.about);

  let parsedReq: any = null;
  const req = raw?.requirements ?? raw?.Requirements;
  const reqHtml = typeof req === "string" && looksLikeHtml(req) ? req : "";
  if (typeof req === "string") {
    const t = req.trim();
    if (t.startsWith("{") || t.startsWith("[")) {
      try {
        parsedReq = JSON.parse(t);
      } catch {
        parsedReq = null;
      }
    }
  } else if (req && typeof req === "object") {
    parsedReq = req;
  }

  const docsJson = toRows(parsedReq?.docs ?? parsedReq?.documents);
  const stepsJson = toRows(parsedReq?.steps);
  const conditionsJson = toRows(parsedReq?.conditions);

  // Primary source = requirements HTML; fullDescription only as secondary for missing side.
  const fromReq = extractLoanRequirementLists(reqHtml);
  const fromFull = extractLoanRequirementLists(fullHtml);

  const finalConditions = firstNonEmpty(
    conditionsJson,
    fromReq.conditions,
    fromFull.conditions,
  );
  const finalDocs = firstNonEmpty(docsJson, fromReq.docs, fromFull.docs);
  const finalSteps = firstNonEmpty(stepsJson, fromReq.steps, fromFull.steps);
  const faq = toFaq(raw?.faq ?? raw?.Faq);

  // If site had real conditions but no مدارک section, do NOT invent generic docs
  // and do NOT clone شرایط into مدارک.
  const docs =
    finalDocs.length > 0
      ? finalDocs
      : finalConditions.length > 0
        ? []
        : fallback.docs;

  const maxAmount = Number(raw?.maxAmount ?? raw?.MaxAmount ?? 0);
  const rate = Number(raw?.interestRate ?? raw?.InterestRate ?? 0);
  const months = Math.max(1, Number(raw?.repaymentMonths ?? raw?.RepaymentMonths ?? 12) || 12);
  const monthly =
    maxAmount > 0
      ? Math.max(1, Math.round((maxAmount * (1 + rate / 100)) / months))
      : fallback.monthly;
  const total = monthly * months;
  const interest = Math.max(0, total - (maxAmount > 0 ? maxAmount : 0));

  return {
    ...fallback,
    about: aboutText || fallback.about,
    aboutHtml,
    monthly,
    total,
    interest: maxAmount > 0 ? interest : fallback.interest,
    docs,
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
        <Card className="mx-4 space-y-3 p-4">
          {d.conditions.map((c) => (
            <div key={`${c.label}-${c.value}`} className="flex items-start gap-2.5 text-sm leading-6">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand">
                <Check size={15} />
              </span>
              <span className="text-right text-ink">{c.value}</span>
            </div>
          ))}
        </Card>

        <Section title="محاسبه‌ی بازپرداخت" />
        <Card className="mx-4 px-4">
          <InfoRow label="قسط ماهانه" value={`${money(d.monthly)} تومان`} />
          <InfoRow label="مجموع بازپرداخت" value={`${money(d.total)} تومان`} />
          <InfoRow label="مجموع سود و کارمزد" value={`${money(d.interest)} تومان`} />
        </Card>

        <Section title="مدارک لازم" />
        <Card className="mx-4 space-y-3 p-4">
          {d.docs.length === 0 ? (
            <p className="text-right text-sm leading-6 text-silver">
              در صفحه این وام بخش جداگانه‌ای برای مدارک نیامده؛ جزئیات در «شرایط وام» آمده است.
            </p>
          ) : (
            d.docs.map((doc) => (
              <div key={doc} className="flex items-start gap-2.5 text-sm leading-6">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand">
                  <FileText size={15} />
                </span>
                <span className="text-right text-ink">{doc}</span>
              </div>
            ))
          )}
        </Card>

        <Section title="درباره‌ی این وام" />
        <Card className="mx-4 p-4">
          {d.aboutHtml ? (
            <div
              className="loan-about text-right text-sm leading-7 text-silver [&_a]:font-bold [&_a]:text-brand [&_h1]:mb-2 [&_h1]:mt-3 [&_h1]:text-base [&_h1]:font-extrabold [&_h1]:text-ink [&_h2]:mb-2 [&_h2]:mt-3 [&_h2]:text-base [&_h2]:font-extrabold [&_h2]:text-ink [&_h3]:mb-2 [&_h3]:mt-3 [&_h3]:text-sm [&_h3]:font-extrabold [&_h3]:text-ink [&_h4]:mb-2 [&_h4]:mt-3 [&_h4]:text-sm [&_h4]:font-bold [&_h4]:text-ink [&_li]:mb-1.5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pr-5 [&_p]:mb-3 [&_strong]:text-ink [&_b]:text-ink [&_table]:my-3 [&_table]:w-full [&_table]:text-[12px] [&_td]:border [&_td]:border-line/15 [&_td]:p-2 [&_th]:border [&_th]:border-line/15 [&_th]:bg-tile/40 [&_th]:p-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pr-5"
              dangerouslySetInnerHTML={{ __html: d.aboutHtml }}
            />
          ) : (
            d.about.split(/\n\n+/).map((para) => (
              <p key={para.slice(0, 24)} className="mb-3 text-right text-sm leading-7 text-silver last:mb-0">
                {para}
              </p>
            ))
          )}
        </Card>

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