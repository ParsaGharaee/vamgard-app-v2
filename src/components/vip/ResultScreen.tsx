"use client";

import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Info,
  XCircle,
} from "lucide-react";
import { inquiryItems, type InquiryId } from "./inquiryData";
import { ReportData } from "./resultData";
import { AiAnalysis } from "./AiAnalysis";
import type { Report } from "./resultStore";
import { SocialSummary } from "./SocialSummary";

/* ---------- قالب‌بندی ---------- */

// مبالغ سرویس «ریال» فرض شده‌اند؛ اگر تومان هستند این مقدار را ۱ کنید
const RIAL_PER_TOMAN = 10;

const num = (n: number) => n.toLocaleString("fa-IR");
const toman = (v: number | string) =>
  `${num(Math.round(Number(v) / RIAL_PER_TOMAN))} تومان`;
const digits = (v: string | number) =>
  String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
// تاریخ شمسی هشت‌رقمی: 13960610
const jDate = (v: string) =>
  /^\d{8}$/.test(v)
    ? digits(`${v.slice(0, 4)}/${v.slice(4, 6)}/${v.slice(6)}`)
    : "—";
// تاریخ میلادی سرویس پلاک به شمسی
const gDate = (v?: string) => {
  const d = new Date(v ?? "");
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("fa-IR");
};
const sum = <T,>(list: T[], pick: (x: T) => number | string) =>
  list.reduce((a, x) => a + Number(pick(x)), 0);

/* ---------- وضعیت‌ها ---------- */

type Tone = "bad" | "warn" | "good" | "info";

const tones = {
  bad: {
    label: "نیازمند توجه",
    icon: XCircle,
    cls: "bg-red-500/10 text-red-500",
  },
  warn: {
    label: "قابل بررسی",
    icon: AlertTriangle,
    cls: "bg-amber-500/10 text-amber-600",
  },
  good: {
    label: "مطلوب",
    icon: CheckCircle2,
    cls: "bg-emerald-500/10 text-emerald-600",
  },
  info: { label: "اطلاعاتی", icon: Info, cls: "bg-brand/10 text-accent" },
};

type SectionData = {
  tone: Tone;
  headline: string;
  help: string;
  body: ReactNode;
  missing?: boolean; // بخشی از نتیجه دریافت نشده است
};

/* ---------- اجزای کوچک ---------- */

// ردیف «عنوان : مقدار»
function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: ReactNode;
  strong?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-[11.5px]">
      <span className="shrink-0 text-silver">{label}</span>
      <span
        className={`min-w-0 break-words text-left ${strong ? "font-black" : "font-bold"}`}
      >
        {value}
      </span>
    </div>
  );
}

function Box({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-silver/20 p-3">
      {title && (
        <div className="mb-1 text-xs font-extrabold leading-5">{title}</div>
      )}
      <div className="divide-y divide-silver/10">{children}</div>
    </div>
  );
}

// عدد برجسته
function Stat({
  label,
  value,
  danger,
}: {
  label: string;
  value: string;
  danger?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-brand/10 p-3">
      <div className="text-[10.5px] text-silver">{label}</div>
      <div
        className={`mt-1 text-xs font-black ${danger ? "text-red-500" : ""}`}
      >
        {value}
      </div>
    </div>
  );
}

const Empty = ({ text }: { text: string }) => (
  <p className="rounded-2xl bg-brand/10 p-3 text-center text-[11.5px]">
    {text}
  </p>
);

const Missing = () => <Empty text="نتیجه‌ی این بخش دریافت نشد." />;

const Heading = ({ children }: { children: ReactNode }) => (
  <h3 className="pt-1 text-xs font-extrabold">{children}</h3>
);

// نتیجه فقط وقتی معتبر است که وضعیت DONE باشد
const ok = <T,>(r?: { status: string; result: T }) =>
  r?.status === "DONE" ? r.result : null;

const failed = (help: string): SectionData => ({
  tone: "warn",
  headline: "نتیجه دریافت نشد",
  help,
  body: <Missing />,
  missing: true,
});

/* ---------- ساخت هر بخش ---------- */

function cheques(data: ReportData): SectionData {
  const help =
    "چک برگشتی یعنی چکی که پرداخت نشده است. رفع سوءاثر یعنی سابقه‌ی برگشت آن چک پاک شده است.";
  const back = ok(data.backCheques);
  const going = ok(data.ongoingCheques);
  const cleared = ok(data.clearedCheques);
  if (!back && !going && !cleared) return failed(help);

  const count = back?.chequeList.length ?? 0;
  const incomplete = !back || !going || !cleared;

  return {
    help,
    missing: incomplete,
    tone: count ? "bad" : incomplete ? "warn" : "good",
    headline: !back
      ? "وضعیت چک برگشتی دریافت نشد"
      : count
        ? `${num(count)} چک برگشتی به مبلغ ${toman(sum(back.chequeList, (c) => c.amount))}`
        : "چک برگشتی ثبت نشده است",
    body: (
      <>
        <Heading>چک‌های برگشتی</Heading>
        {!back ? (
          <Missing />
        ) : !count ? (
          <Empty text="موردی ثبت نشده است." />
        ) : (
          back.chequeList.map((c) => (
            <Box key={c.id} title={toman(c.amount)}>
              <Row label="علت برگشت" value={c.dishonorReason} />
              <Row label="تاریخ چک" value={jDate(c.date)} />
              <Row label="تاریخ برگشت" value={jDate(c.backDate)} />
              <Row label="بانک و شعبه" value={c.dishonoringBranchName} />
              <Row label="شماره چک" value={digits(c.number)} />
              <Row label="شماره حساب" value={digits(c.accountNumber)} />
            </Box>
          ))
        )}

        <Heading>چک‌های در راه</Heading>
        {!going ? (
          <Missing />
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div className="col-span-2">
              <Stat
                label="مبلغ چک‌های در راه (هنوز سررسید یا تسویه نشده)"
                value={toman(going.onGoing)}
              />
            </div>
            <Stat
              label="مبلغ پاس‌شده"
              value={toman(sum(going.ownersInfo, (o) => o.cleared))}
            />
            <Stat
              label="مبلغ برگشتی"
              value={toman(sum(going.ownersInfo, (o) => o.bounced))}
              danger={sum(going.ownersInfo, (o) => o.bounced) > 0}
            />
          </div>
        )}

        <Heading>چک‌های رفع سوءاثر شده</Heading>
        {!cleared ? (
          <Missing />
        ) : !cleared.chequeList.length ? (
          <Empty text="موردی ثبت نشده است." />
        ) : (
          cleared.chequeList.map((c) => (
            <Box key={c.idCheque} title={toman(c.amount)}>
              <Row label="مبلغ برگشت‌خورده" value={toman(c.bouncedAmount)} />
              <Row label="تاریخ سررسید" value={jDate(c.deadlineDate)} />
              <Row label="تاریخ برگشت" value={jDate(c.bouncedDate)} />
              <Row label="تاریخ رفع سوءاثر" value={jDate(c.clearedDate)} />
              <Row label="شعبه برگشت‌زننده" value={c.bouncedAtBranchName} />
              <Row label="شعبه افتتاح حساب" value={c.originBranchName} />
              <Row label="شعبه رفع سوءاثر" value={c.clearingBranchName} />
              <Row label="سریال چک" value={digits(c.chequeSerialNumber)} />
              <Row
                label="شبا"
                value={
                  <span dir="ltr" className="break-all">
                    {c.iban}
                  </span>
                }
              />
            </Box>
          ))
        )}
      </>
    ),
  };
}

function loans(data: ReportData): SectionData {
  const help =
    "وام‌ها و تسهیلاتی که این شخص دریافت کرده است. «سررسید گذشته»، «معوق» و «مشکوک‌الوصول» یعنی اقساط به‌موقع پرداخت نشده‌اند.";
  const r = ok(data.facilities);
  if (!r) return failed(help);

  const late = [
    { label: "سررسید گذشته", value: Number(r.facilityPastExpiredTotalAmount) },
    { label: "معوق", value: Number(r.facilityDeferredTotalAmount) },
    { label: "مشکوک‌الوصول", value: Number(r.facilitySuspiciousTotalAmount) },
  ];
  const lateTotal = sum(late, (x) => x.value);
  const count = r.facilityList.length;
  const debt = Number(r.facilityDebtTotalAmount);

  return {
    help,
    tone: lateTotal ? "bad" : count || debt ? "info" : "good",
    headline: lateTotal
      ? `بدهی پرداخت‌نشده: ${toman(lateTotal)}`
      : count || debt
        ? `مانده بدهی ${toman(debt)}، بدون معوقه‌ی کلی`
        : "تسهیلاتی ثبت نشده است",
    body: (
      <>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="مجموع تسهیلات" value={toman(r.facilityTotalAmount)} />
          <Stat label="مجموع مانده بدهی" value={toman(debt)} />
          {late.map((x) => (
            <Stat
              key={x.label}
              label={x.label}
              value={toman(x.value)}
              danger={x.value > 0}
            />
          ))}
        </div>
        {r.facilityList.map((f) => (
          <Box key={f.FacilityRequestNo} title={f.FacilityBranch}>
            <Row label="وضعیت" value={f.FacilityStatus} strong />
            <Row label="مبلغ اصل وام" value={toman(f.FacilityAmountOrginal)} />
            <Row label="سود" value={toman(f.FacilityBenefitAmount)} />
            <Row
              label="مانده بدهی"
              value={toman(f.FacilityDebtorTotalAmount)}
              strong
            />
            <Row
              label="سررسید گذشته"
              value={toman(f.FacilityPastExpiredAmount)}
            />
            <Row label="معوق" value={toman(f.FacilityDeferredAmount)} />
            <Row
              label="مشکوک‌الوصول"
              value={toman(f.FacilitySuspiciousAmount)}
            />
            <Row label="تاریخ دریافت" value={jDate(f.FacilitySetDate)} />
            <Row label="تاریخ پایان" value={jDate(f.FacilityEndDate)} />
            <Row label="شماره پرونده" value={digits(f.FacilityRequestNo)} />
          </Box>
        ))}
      </>
    ),
  };
}

function guarantees(data: ReportData): SectionData {
  const help =
    "وام‌هایی که این شخص ضامن آن‌ها شده است. اگر وام‌گیرنده پرداخت نکند، بانک می‌تواند از ضامن مطالبه کند.";
  const r = ok(data.guarantees);
  if (!r) return failed(help);

  const list = r.debtorList;
  const late = sum(
    list,
    (g) =>
      Number(g.pastExpiredAmount) +
      Number(g.deferredAmount) +
      Number(g.suspiciousAmount),
  );

  return {
    help,
    tone: late ? "bad" : list.length ? "warn" : "good",
    headline: !list.length
      ? "ضامن هیچ وامی نیست"
      : `${num(list.length)} ضمانت، ${late ? `${toman(late)} پرداخت‌نشده` : "بدون معوقه"}`,
    body: list.length ? (
      list.map((g) => (
        <Box
          key={g.requestNumber}
          title={`وام‌گیرنده: ${g.debtorFirstName} ${g.debtorLastName}`}
        >
          <Row label="مبلغ اصل وام" value={toman(g.orginalAmount)} />
          <Row label="مانده بدهی" value={toman(g.totalAmount)} strong />
          <Row label="سود" value={toman(g.benefitAmount)} />
          <Row label="سررسید گذشته" value={toman(g.pastExpiredAmount)} />
          <Row label="معوق" value={toman(g.deferredAmount)} />
          <Row label="مشکوک‌الوصول" value={toman(g.suspiciousAmount)} />
          <Row label="جریمه دیرکرد" value={toman(g.latePenaltyAmount)} />
          <Row label="سهم ضمانت" value={`٪${digits(g.guarantyPercent)}`} />
          <Row label="بانک و شعبه" value={g.branchDescription} />
          <Row label="تاریخ شروع" value={jDate(g.setDate)} />
          <Row label="تاریخ پایان" value={jDate(g.endDate)} />
          <Row label="شماره پرونده" value={digits(g.requestNumber)} />
        </Box>
      ))
    ) : (
      <Empty text="موردی ثبت نشده است." />
    ),
  };
}

function sana(data: ReportData): SectionData {
  const help = "ثنا سامانه‌ی ابلاغ الکترونیک قوه قضاییه است.";
  const r = ok(data.sana);
  if (!r) return failed(help);
  const registered = String(r.registered) === "true";

  return {
    help,
    tone: registered ? "good" : "warn",
    headline: registered
      ? "در سامانه ثنا ثبت‌نام دارد"
      : "در سامانه ثنا ثبت‌نام ندارد",
    body: <Empty text={r.message} />,
  };
}

function plates(data: ReportData): SectionData {
  const help =
    "پلاک «فعال» در اختیار شخص است و پلاک «فک‌شده» دیگر اعتبار استفاده ندارد.";
  const r = ok(data.plates);
  if (!r) return failed(help);
  const active = r.plateNumbers.filter((p) => !p.revoked).length;

  return {
    help,
    tone: "info",
    headline: `${num(active)} پلاک فعال، ${num(r.plateNumbers.length - active)} پلاک فک‌شده`,
    body: r.plateNumbers.length ? (
      r.plateNumbers.map((p) => (
        <Box key={p.serialNumber}>
          <div className="flex items-center justify-between gap-2 pb-2">
            <span className="whitespace-pre rounded-lg border-2 border-current border-r-[10px] border-r-blue-700 px-3 py-1.5 text-sm font-black">
              {p.plateNumber}
            </span>
            <span
              className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                p.revoked ? "bg-silver/15 text-silver" : tones.good.cls
              }`}
            >
              {p.revoked ? "فک‌شده" : "فعال"}
            </span>
          </div>
          {p.revoked && (
            <Row label="تاریخ فک" value={gDate(p.revokedDateTime)} />
          )}
          {p.revokedDescription && (
            <Row label="توضیح" value={p.revokedDescription} />
          )}
          <Row label="شماره سریال" value={digits(p.serialNumber)} />
        </Box>
      ))
    ) : (
      <Empty text="پلاکی ثبت نشده است." />
    ),
  };
}
// بدهی مالیاتی
function tax(data: ReportData): SectionData {
  const help = "بدهی ثبت‌شده در سازمان امور مالیاتی، به تفکیک سال.";
  const r = ok(data.tax);
  if (!r) return failed(help);
  const total = sum(r.debts, (d) => d.debtAmount);

  return {
    help,
    tone: total > 0 ? "bad" : "good",
    headline:
      total > 0 ? `بدهی مالیاتی: ${toman(total)}` : "بدهی مالیاتی ندارد",
    body: r.debts.length ? (
      r.debts.map((d, i) => (
        <Box key={i} title={`${d.taxTypeTitle}، سال ${digits(d.taxYear)}`}>
          <Row label="مانده بدهی" value={toman(d.debtAmount)} strong />
          <Row label="مبلغ مالیات" value={toman(d.amount)} />
          <Row label="بستانکاری" value={toman(d.creditAmount)} />
          <Row label="نوع بدهی" value={d.liabilityTypeTitle} />
          <Row label="منشأ بدهی" value={d.liabilitySourceTitle} />
          <Row label="دوره" value={digits(d.taxPeriod)} />
          <Row label="کد اداره مالیاتی" value={digits(d.taxOffice)} />
        </Box>
      ))
    ) : (
      <Empty text="موردی ثبت نشده است." />
    ),
  };
}

// شبکه‌های اجتماعی
function social(data: ReportData) {
  const r = ok(data.socials);
  // نبودِ داده با «صفر حساب» اشتباه نشود
  if (!r) {
    return (
      <div className="surface mt-3 rounded-3xl p-4">
        <Empty text="حسابی در شبکه‌های اجتماعی ثبت نشده است." />
      </div>
    );
  }
  return <SocialSummary accounts={r.accounts} />;
}

const builders: Record<InquiryId, (d: ReportData) => SectionData> = {
  bouncedCheque: cheques,
  loans,
  guarantees,
  sana,
  vehiclePlate: plates,
  taxDebt: tax,
};

/* ---------- صفحه ---------- */

export function ResultScreen({
  report,
  onNew,
}: {
  report: Report;
  onNew?: () => void;
}) {
  const sections = inquiryItems
    .filter((i) => report.items.includes(i.id))
    .map((item) => ({ ...item, ...builders[item.id](report.data) }));

  // بخش‌های نیازمند توجه از ابتدا باز هستند
  const [open, setOpen] = useState<InquiryId[]>(() =>
    sections.filter((s) => s.tone === "bad").map((s) => s.id),
  );

  const toggle = (id: InquiryId) =>
    setOpen((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const jump = (id: InquiryId) => {
    setOpen((p) => (p.includes(id) ? p : [...p, id]));
    document
      .getElementById(`section-${id}`)
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const attention = sections.filter((s) => s.tone === "bad").length;
  const hasMissing = sections.some((s) => s.missing);
  const name = ok(report.data.backCheques)?.name;

  return (
    <div dir="rtl" className="bg-bg px-4 py-4">
      {/* سربرگ گزارش */}
      <div className="rounded-3xl bg-brand p-5 text-white">
        <div className="text-[11px] text-white/75">گزارش استعلام</div>
        <h1 className="mt-1 text-xl font-black">{name ?? "نتیجه استعلام"}</h1>
        <div className="mt-3 flex justify-between gap-3 text-[11px] text-white/85">
          <span>کد ملی: {digits(report.nationalCode)}</span>
          <span>{new Date(report.createdAt).toLocaleDateString("fa-IR")}</span>
        </div>
        <div className="mt-3 rounded-2xl bg-black/20 p-3 text-xs font-bold">
          {attention
            ? `${num(attention)} مورد از ${num(sections.length)} بخش نیازمند توجه است`
            : hasMissing
              ? "گزارش کامل نیست؛ بخشی از نتایج دریافت نشد"
              : "مورد نیازمند توجه فوری دیده نشد"}
          {attention > 0 && hasMissing && " (بخشی از نتایج دریافت نشد)"}
        </div>
      </div>

      {/* خلاصه در یک نگاه */}
      <h2 className="mb-2 mt-5 text-sm font-extrabold">در یک نگاه</h2>
      <div className="surface divide-y divide-silver/15 rounded-3xl px-3">
        {sections.map((s) => {
          const t = tones[s.tone];
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => jump(s.id)}
              className="flex w-full items-center gap-2.5 py-3 text-right"
            >
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${t.cls}`}
              >
                <t.icon size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-extrabold">{s.title}</span>
                <span className="block text-[10.5px] leading-5 text-silver">
                  {s.headline}
                </span>
              </span>
              <span
                className={`shrink-0 rounded-full px-2 py-1 text-[9.5px] font-bold ${t.cls}`}
              >
                {t.label}
              </span>
            </button>
          );
        })}
      </div>
      <AiAnalysis report={report} />
      {social(report.data)}

      {/* جزئیات */}
      <h2 className="mb-2 mt-5 text-sm font-extrabold">جزئیات</h2>
      <div className="space-y-3">
        {sections.map(({ id, title, icon: Icon, tone, help, body }) => {
          const isOpen = open.includes(id);
          return (
            <section
              key={id}
              id={`section-${id}`}
              className="surface scroll-mt-3 rounded-3xl"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(id)}
                className="flex w-full items-center gap-2.5 p-4 text-right"
              >
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${tones[tone].cls}`}
                >
                  <Icon size={20} />
                </span>
                <span className="flex-1 text-[13px] font-extrabold">
                  {title}
                </span>
                <ChevronDown
                  size={18}
                  className={`transition ${isOpen ? "rotate-180" : ""}`}
                />
              </button>
              <div hidden={!isOpen} className="space-y-3 px-4 pb-4">
                <p className="text-[10.5px] leading-5 text-silver">{help}</p>
                {body}
              </div>
            </section>
          );
        })}
      </div>

      <p className="mt-4 text-center text-[10.5px] leading-5 text-silver">
        این گزارش بر اساس اطلاعات دریافتی از سامانه‌های مربوط در زمان استعلام
        تهیه شده است.
      </p>
      <button
        type="button"
        onClick={onNew}
        className="mt-3 w-full rounded-2xl bg-brand py-3 text-sm font-black text-white active:scale-[0.98]"
      >
        استعلام جدید
      </button>
    </div>
  );
}
