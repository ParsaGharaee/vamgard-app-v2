"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileSpreadsheet,
  ShieldAlert,
  ShieldCheck,
  Clock,
  RefreshCw,
  Download,
  FileText,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Landmark,
  Info,
  Check,
} from "lucide-react";
import { InfoRow, ServiceHeader, VamButton } from "../shared";
import {
  NationalCodeInput,
  isValidNationalCode,
} from "../shared/inputs/NationalCodeInput";
import { MobileInput, isValidMobile } from "../shared/inputs/MobileInput";
import { OtpInput } from "../shared/inputs/OtpInput";
import { FillFromProfileButton } from "../shared/FillFromProfileButton";
import { ServicePriceBar } from "@/src/components/pay/ServicePriceBar";
import { ResultExport } from "@/src/components/pay/ResultExport";
import { useServiceActionGate } from "@/src/components/pay/useServiceActionGate";
import { CreditGauge } from "@/src/components/credit/CreditGauge";
import { fa } from "@/src/lib/format";
import { gradeFromScore, loadSession, saveSession } from "@/src/lib/session";
import { rememberPersonNationalCode } from "@/src/lib/profileIdentity";
import { addCreditHistory, addServiceHistory } from "@/src/lib/historyStore";
import { authorizeSms, inquireRaw, inquireService, verifySms } from "@/src/lib/finnotech/api-client";
import { mapFinnotechError } from "@/src/lib/finnotech/errors";
import { openCreditReportPdf } from "@/src/lib/creditReportHtml";
import { useLiveServicePrice } from "@/src/lib/useLiveServicePrice";

/**
 * Finnotech special credit report (docs):
 * 1) SMS authorize with ONLY submit scope (multi-scope → «اسکوپ‌های درخواستی پشتیبانی نمی‌شوند»)
 * 2) POST /assessmentSubmit/json → assessmentId
 * 3) Poll via CC /ccAssessmentInquiry (no second OTP; inquiry SMS scope is separate)
 * 4) VamGard HTML/PDF from JSON
 */
const FINNOTECH_SUBMIT_JSON =
  "credit-v2-clients-client-id-assessment-submit-json-post-submit-post";
const FINNOTECH_CC_INQUIRY =
  "credit-v2-clients-client-id-cc-assessment-inquiry-get";
/** Single scope only — Finnotech rejects combined SMS scopes on this client. */
const CREDIT_ASSESSMENT_SMS_SCOPES = "credit:assessment-submit-json:post";
const MAX_POLL_ATTEMPTS = 40;

type Step = 1 | 2 | 3 | 4;
type OutputType = "json" | "pdf";
type AssessmentLevel = "base" | "standard" | "advance";

interface CreditReportData {
  user?: {
    name?: string;
    fullName?: string;
    nationalCode?: string;
  };
  creditScore?: {
    score?: number | string;
    risk?: string;
    riskGrade?: string;
    description?: string;
  };
  positiveSignalList?: Array<{ title?: string; description?: string }>;
  attentionSignalList?: Array<{ title?: string; description?: string }>;
  facilityTotalAmount?: string;
  facilityDebtTotalAmount?: string;
  facilityPastExpiredTotalAmount?: string;
  facilityDeferredTotalAmount?: string;
  facilitySuspiciousTotalAmount?: string;
  guaranteeTotalAmount?: string;
  guaranteeDebtTotalAmount?: string;
  guaranteePastExpiredTotalAmount?: string;
  facilityList?: Array<{
    bankName?: string;
    amountOrginal?: string;
    FacilityAmountOrginal?: string;
    debtorTotalAmount?: string;
    FacilityDebtorTotalAmount?: string;
    pastExpiredAmount?: string;
    FacilityPastExpiredAmount?: string;
    deferredAmount?: string;
    FacilityDeferredAmount?: string;
    suspiciousAmount?: string;
    FacilitySuspiciousAmount?: string;
  }>;
  guaranteeList?: Array<{
    bankName?: string;
    amountOrginal?: string;
    FacilityAmountOrginal?: string;
    debtorTotalAmount?: string;
    FacilityDebtorTotalAmount?: string;
    pastExpiredAmount?: string;
    FacilityPastExpiredAmount?: string;
  }>;
}

interface AssessmentInquiryResponse {
  responseCode: string;
  trackId?: string;
  assessmentId: string;
  status: "IN_PROGRESS" | "DONE" | "FAILED";
  stage?: string;
  progress?: number;
  level?: AssessmentLevel;
  outputType?: OutputType;
  data?: CreditReportData;
  fileName?: string;
  contentBase64?: string;
}

const STEPS = [
  { id: 1 as Step, label: "ثبت اطلاعات" },
  { id: 2 as Step, label: "کد تأیید" },
  { id: 3 as Step, label: "پردازش" },
  { id: 4 as Step, label: "نتیجه" },
];

const STAGE_LABELS: Record<string, string> = {
  CREATED: "ثبت اولیه درخواست",
  ACCESS_INQUIRY: "بررسی سطح دسترسی",
  MAIN_SUBMIT: "ارسال استعلام اصلی",
  MAIN_POLL: "دریافت اطلاعات اصلی",
  BOUNCED_CHEQUE: "بررسی سوابق چک برگشتی",
  SCORE_SUBMIT: "ثبت درخواست امتیاز اعتباری",
  SCORE_POLL: "محاسبه امتیاز اعتباری",
  HISTORY_SUBMIT: "ثبت استعلام سوابق",
  HISTORY_POLL: "دریافت سوابق اعتباری",
  TAX_FETCH: "دریافت اطلاعات مالیاتی",
  CHEQUE_BASE_SUBMIT: "ثبت استعلام پایه چک",
  CHEQUE_BASE_POLL: "دریافت اطلاعات پایه چک",
  DONE: "تکمیل شده",
  FAILED: "ناموفق",
};

const LEVEL_LABELS: Record<AssessmentLevel, string> = {
  base: "پایه",
  standard: "استاندارد",
  advance: "پیشرفته",
};

const formatRial = (raw?: string | number) => {
  if (raw === undefined || raw === null || raw === "") return "—";
  const num = Number(raw);
  if (!Number.isFinite(num)) return fa(String(raw));
  return `${fa(num.toLocaleString("en-US"))} ریال`;
};

const toNum = (v: unknown): number => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

const pickNonEmpty = (...vals: Array<string | number | undefined>) =>
  vals.find((v) => v !== undefined && v !== null && String(v).trim() !== "");

const sumKnown = (
  rows: Array<unknown>,
  picker: (row: unknown) => string | number | undefined,
): number | undefined => {
  let total = 0;
  let hasKnown = false;
  for (const row of rows) {
    const val = picker(row);
    if (val === undefined || val === null || String(val).trim() === "") continue;
    const n = Number(val);
    if (!Number.isFinite(n)) continue;
    total += n;
    hasKnown = true;
  }
  return hasKnown ? total : undefined;
};

export default function CreditAssessmentFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [polling, setPolling] = useState(false);
  const [generalError, setGeneralError] = useState("");
  const [showFormErrors, setShowFormErrors] = useState(false);

  // مرحله ۱
  const [nationalCode, setNationalCode] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  // Always the special full JSON assessment → VamGard HTML/PDF report.
  const outputType: OutputType = "json";

  // مرحله ۲ — OTP مجوز گزارش اعتباری
  const [otpError, setOtpError] = useState("");
  const [otpKey, setOtpKey] = useState(0);
  const [finnotechSmsTrackId, setFinnotechSmsTrackId] = useState<string>();
  const [finnotechSmsToken, setFinnotechSmsToken] = useState<string>();
  const [reportPayload, setReportPayload] = useState<unknown>(null);

  // مرحله ۳ و ۴ (Polling و نتیجه)
  const [assessmentId, setAssessmentId] = useState("");
  const [inquiryData, setInquiryData] =
    useState<AssessmentInquiryResponse | null>(null);
  const [pollAttempt, setPollAttempt] = useState(0);
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  const submitServiceId = FINNOTECH_SUBMIT_JSON;

  const priceToman = useLiveServicePrice("credit-assessment");

  const { runWithGate, GateSheets, priceToman: gatedPrice } = useServiceActionGate(
    priceToman,
    "اعتبارسنجی بانکی",
    { serviceKey: "credit-assessment", historyHref: "/services/credit-assessment" }
  );
  const chargeToman = gatedPrice > 0 ? gatedPrice : priceToman;

  // مرحله ۱: فرم ← پرداخت ← OTP فینوتک (نه OTP وام‌گرد)
  const handleStep1Submit = () => {
    setGeneralError("");
    setShowFormErrors(true);

    if (!isValidNationalCode(nationalCode) || !isValidMobile(mobileNumber)) {
      return;
    }

    runWithGate(() => {
      setShowFormErrors(false);
      setOtpError("");
      void (async () => {
        setLoading(true);
        try {
          const auth = await authorizeSms(submitServiceId, mobileNumber, {
            scopes: CREDIT_ASSESSMENT_SMS_SCOPES,
          });
          if (!auth?.ok) {
            throw new Error(
              mapFinnotechError({
                message:
                  (typeof auth?.error === "string" && auth.error) ||
                  "ارسال کد تأیید درخواست اعتبارسنجی ناموفق بود.",
              }),
            );
          }
          setFinnotechSmsTrackId(
            auth.result?.trackId || auth.result?.smsTrackId || auth.trackId,
          );
          setStep(2);
        } catch (e) {
          setGeneralError(
            e instanceof Error ? e.message : "ارسال پیامک تأیید ناموفق بود.",
          );
        } finally {
          setLoading(false);
        }
      })();
    });
  };

  // مرحله ۲: تأیید OTP فینوتک ← ثبت درخواست گزارش
  const handleOtpComplete = async (code: string) => {
    if (code.length < 4) return;
    setLoading(true);
    setOtpError("");

    try {
      const verified = await verifySms({
        serviceId: submitServiceId,
        mobile: mobileNumber,
        otp: code,
        trackId: finnotechSmsTrackId,
        scopes: CREDIT_ASSESSMENT_SMS_SCOPES,
        nid: nationalCode,
        nationalCode,
      });
      if (!verified?.ok) {
        setOtpError(
          mapFinnotechError({
            message:
              (typeof verified?.error === "string" && verified.error) ||
              "کد تأیید درخواست اعتبارسنجی اشتباه است.",
          }),
        );
        setOtpKey((k) => k + 1);
        setLoading(false);
        return;
      }

      const smsToken =
        (typeof verified.accessToken === "string" && verified.accessToken) ||
        (typeof verified.result?.accessToken === "string" &&
          verified.result.accessToken) ||
        undefined;
      if (smsToken) setFinnotechSmsToken(smsToken);

      // Bind NID only when this inquiry is for the logged-in account holder.
      void rememberPersonNationalCode(nationalCode, { contextMobile: mobileNumber });

      const live = await inquireService(
        submitServiceId,
        {
          nationalCode,
          mobileNumber,
        },
        { smsAccessToken: smsToken },
      );
      if (!live.ok) {
        throw new Error(
          typeof live.error === "string"
            ? live.error
            : "ثبت درخواست اعتبارسنجی ناموفق بود.",
        );
      }
      const assessment =
        (live.result as { assessmentId?: string })?.assessmentId ||
        String((live.result as { id?: string })?.id || live.trackId || "");
      if (!assessment) throw new Error("شناسه گزارش از فینوتک دریافت نشد.");

      setAssessmentId(assessment);
      setInquiryData({
        responseCode: String(live.responseCode || ""),
        assessmentId: assessment,
        status: "IN_PROGRESS",
        stage: "CREATED",
        progress: 15,
      });
      setPollAttempt(0);
      setStep(3);
    } catch (e) {
      setGeneralError(
        e instanceof Error
          ? e.message
          : "خطا در ثبت درخواست اعتبارسنجی. از انطباق شماره موبایل و کد ملی (شاهکار) اطمینان حاصل کنید.",
      );
    } finally {
      setLoading(false);
    }
  };

  // مرحله ۳: استعلام وضعیت گزارش از فینوتک (poll تا DONE؛ نبودن data خطا نیست)
  const fetchAssessmentStatus = async (id: string, attempt: number) => {
    setPolling(true);
    setGeneralError("");
    try {
      // SMS token only has submit scope → poll with CC inquiry (no second OTP).
      let live = await inquireService(FINNOTECH_CC_INQUIRY, {
        assessmentId: String(id),
      });
      if (!live.ok) {
        const raw = await inquireRaw({
          method: "GET",
          path: "/credit/v2/clients/{clientId}/ccAssessmentInquiry",
          query: { assessmentId: String(id) },
          serviceId: FINNOTECH_CC_INQUIRY,
          scope: "credit:cc-assessment-inquiry:get",
        });
        if (!raw.ok) {
          throw new Error(
            typeof live.error === "string"
              ? live.error
              : typeof raw.error === "string"
                ? raw.error
                : "خطا در استعلام وضعیت گزارش",
          );
        }
        live = raw;
      }

      const payload = (live.result || {}) as AssessmentInquiryResponse & {
        result?: AssessmentInquiryResponse;
      };
      // Nested result shapes vary; prefer inner assessment status when present.
      const inner =
        payload.result && typeof payload.result === "object"
          ? payload.result
          : payload;
      const rawStatus = String(
        inner.status || payload.status || "IN_PROGRESS",
      ).toUpperCase();
      const status: AssessmentInquiryResponse["status"] =
        rawStatus === "DONE" || rawStatus === "FAILED"
          ? (rawStatus as "DONE" | "FAILED")
          : "IN_PROGRESS";
      // While IN_PROGRESS, missing report body is expected (Finnotech docs).
      const reportData =
        (inner.data as CreditReportData | undefined) ||
        (payload.data as CreditReportData | undefined) ||
        (status === "DONE" &&
        inner &&
        !(inner as { data?: unknown }).data &&
        ((inner as CreditReportData).creditScore ||
          (inner as CreditReportData).user)
          ? (inner as CreditReportData)
          : undefined);

      const mockRes: AssessmentInquiryResponse = {
        responseCode: String(live.responseCode || payload.responseCode || ""),
        trackId: live.trackId || inner.trackId || payload.trackId,
        assessmentId: String(inner.assessmentId || payload.assessmentId || id),
        status,
        stage: inner.stage || payload.stage,
        progress:
          typeof inner.progress === "number"
            ? inner.progress
            : typeof payload.progress === "number"
              ? payload.progress
              : status === "DONE"
                ? 100
                : Math.min(90, 15 + attempt * 2),
        level: inner.level || payload.level || "advance",
        outputType: inner.outputType || payload.outputType || outputType,
        data: reportData,
        fileName: inner.fileName || payload.fileName,
        contentBase64: inner.contentBase64 || payload.contentBase64,
      };

      setInquiryData(mockRes);
      if (mockRes.status === "DONE") {
        const fullPayload = {
          assessmentId: mockRes.assessmentId || id,
          ...(typeof live.result === "object" && live.result
            ? (live.result as object)
            : {}),
          data: mockRes.data,
        };
        setReportPayload(fullPayload);
        const score = Number(mockRes.data?.creditScore?.score || 0);
        const grade =
          mockRes.data?.creditScore?.risk ||
          mockRes.data?.creditScore?.riskGrade ||
          (score ? gradeFromScore(score) : undefined);
        const session = loadSession();
        if (score) {
          void rememberPersonNationalCode(nationalCode, {
            contextMobile: mobileNumber,
          });
          saveSession({
            ...loadSession(),
            // Keep auth state as-is; credit score alone must not mark someone logged-in.
            loggedIn: Boolean(session.loggedIn && session.sessionToken),
            creditScore: score,
            creditGrade: grade,
          });
          addCreditHistory({
            score,
            grade: grade || gradeFromScore(score),
            riskLabel: score >= 680 ? "بسیار کم‌ریسک" : "کم‌ریسک",
            facilitiesCount: 1,
            bouncedCheques: 0,
          });
          addServiceHistory({
            serviceId: "credit-assessment",
            title: "اعتبارسنجی بانکی",
            href: "/services/credit-assessment",
            amountToman: chargeToman,
            summary: `رتبه ${grade || "—"} · امتیاز ${fa(score)}`,
            rows: [
              { label: "کد ملی", value: fa(nationalCode) },
              { label: "شماره موبایل", value: fa(mobileNumber) },
              { label: "امتیاز اعتباری", value: `${fa(score)} از ۹۰۰` },
              { label: "رتبه اعتباری", value: grade || "—" },
            ],
          });
        }
        setStep(4);
        // Do not auto-open here: async poll is not a user gesture → popup
        // blockers / Chrome omnibox can turn blob: into a Google search.
      } else if (mockRes.status === "FAILED") {
        setGeneralError(
          "تهیه گزارش اعتباری با خطا مواجه شد. لطفاً مجدداً تلاش کنید.",
        );
      } else if (attempt >= MAX_POLL_ATTEMPTS) {
        setGeneralError(
          "آماده‌سازی گزارش بیش از حد طول کشید. کمی بعد «بررسی دستی وضعیت» را بزنید.",
        );
      }
    } catch (e) {
      setGeneralError(
        e instanceof Error ? e.message : "خطا در دریافت وضعیت گزارش اعتباری.",
      );
    } finally {
      setPolling(false);
    }
  };

  // Polling خودکار در مرحله ۳ — فاصله معقول + سقف تلاش (مستند فینوتک)
  useEffect(() => {
    if (step !== 3 || !assessmentId) return;
    if (pollAttempt >= MAX_POLL_ATTEMPTS) return;
    if (inquiryData?.status === "DONE" || inquiryData?.status === "FAILED")
      return;
    const timer = setTimeout(() => {
      const nextAttempt = pollAttempt + 1;
      setPollAttempt(nextAttempt);
      void fetchAssessmentStatus(assessmentId, nextAttempt);
    }, 2500);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, assessmentId, pollAttempt, inquiryData?.status]);

  const handleDownloadPdf = () => {
    if (reportPayload || inquiryData?.data) {
      openCreditReportPdf(
        reportPayload || { assessmentId, data: inquiryData?.data },
      );
      return;
    }
    if (!inquiryData?.contentBase64) return;
    const raw = inquiryData.contentBase64.startsWith("data:application/pdf")
      ? inquiryData.contentBase64
      : `data:application/pdf;base64,${inquiryData.contentBase64}`;
    const link = document.createElement("a");
    link.href = raw;
    link.download =
      inquiryData.fileName || `CreditReport-${nationalCode}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetForm = () => {
    setStep(1);
    setNationalCode("");
    setMobileNumber("");
    setAssessmentId("");
    setInquiryData(null);
    setPollAttempt(0);
    setShowMoreDetails(false);
    setShowFormErrors(false);
    setGeneralError("");
    setOtpError("");
  };

  const progressWidth =
    step === 1
      ? "0%"
      : step === 2
        ? "calc(33.33% - 16px)"
        : step === 3
          ? "calc(66.66% - 32px)"
          : "calc(100% - 48px)";

  type FacilityRow = NonNullable<CreditReportData["facilityList"]>[number];
  type GuaranteeRow = NonNullable<CreditReportData["guaranteeList"]>[number];
  const facilities = inquiryData?.data?.facilityList || [];
  const guarantees = inquiryData?.data?.guaranteeList || [];
  const fallbackFacilityTotal = sumKnown(
    facilities,
    (f) => (f as FacilityRow).FacilityAmountOrginal ?? (f as FacilityRow).amountOrginal,
  );
  const fallbackFacilityDebt = sumKnown(
    facilities,
    (f) =>
      (f as FacilityRow).FacilityDebtorTotalAmount ?? (f as FacilityRow).debtorTotalAmount,
  );
  const fallbackFacilityPast = sumKnown(
    facilities,
    (f) =>
      (f as FacilityRow).FacilityPastExpiredAmount ?? (f as FacilityRow).pastExpiredAmount,
  );
  const fallbackFacilityDeferred = sumKnown(
    facilities,
    (f) =>
      (f as FacilityRow).FacilityDeferredAmount ?? (f as FacilityRow).deferredAmount,
  );
  const fallbackFacilitySuspicious = sumKnown(
    facilities,
    (f) =>
      (f as FacilityRow).FacilitySuspiciousAmount ?? (f as FacilityRow).suspiciousAmount,
  );
  const fallbackGuaranteeTotal = sumKnown(
    guarantees,
    (g) =>
      (g as GuaranteeRow).FacilityAmountOrginal ?? (g as GuaranteeRow).amountOrginal,
  );
  const fallbackGuaranteeDebt = sumKnown(
    guarantees,
    (g) =>
      (g as GuaranteeRow).FacilityDebtorTotalAmount ??
      (g as GuaranteeRow).debtorTotalAmount,
  );
  const fallbackGuaranteePast = sumKnown(
    guarantees,
    (g) =>
      (g as GuaranteeRow).FacilityPastExpiredAmount ??
      (g as GuaranteeRow).pastExpiredAmount,
  );

  return (
    <div className="bg-bg min-h-screen text-ink pb-10">
      <ServiceHeader title="اعتبارسنجی بانکی" />

      <div className="px-4 mt-5">
        {/* استپر ۴ مرحله‌ای */}
        <div className="surface rounded-2xl p-4 mb-6 border border-line/5">
          <div className="flex items-center justify-between relative">
            <div className="absolute right-6 left-6 top-4 h-0.5 bg-line/15 -z-0" />
            <div
              className="absolute right-6 top-4 h-0.5 bg-brand transition-all duration-500 -z-0"
              style={{ width: progressWidth }}
            />

            {STEPS.map((s) => {
              const isCompleted = step > s.id;
              const isActive = step === s.id;

              return (
                <div
                  key={s.id}
                  className="flex flex-col items-center gap-1.5 z-10"
                >
                  <div
                    className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-black transition-all duration-300 ${
                      isCompleted
                        ? "bg-emerald-500 text-white"
                        : isActive
                          ? "bg-brand text-white ring-4 ring-brand/15"
                          : "bg-tile text-silver border border-line/15"
                    }`}
                  >
                    {isCompleted ? <Check size={15} /> : fa(s.id)}
                  </div>
                  <span
                    className={`text-[10px] font-extrabold ${
                      isActive
                        ? "text-brand"
                        : isCompleted
                          ? "text-emerald-500"
                          : "text-silver"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {generalError && (
          <div className="bg-red-500/10 text-red-500 text-xs font-bold p-3.5 rounded-2xl mb-5 text-right flex items-center gap-2 animate-in fade-in">
            <ShieldAlert size={18} className="shrink-0" />
            <span>{generalError}</span>
          </div>
        )}

        {/* مرحله ۱: ورود کد ملی، موبایل و نوع خروجی */}
        {step === 1 && (
          <div className="animate-in slide-in-from-right-4 fade-in duration-300">
            <p className="text-xs text-silver leading-6 mb-4 text-right px-1">
              کد ملی و شماره موبایلی را وارد کنید که به نام یک نفر باشد (شاهکار). در غیر این صورت کد تأیید رد می‌شود.
            </p>

            <FillFromProfileButton
              onFill={(u) => {
                if (u.nationalCode) setNationalCode(u.nationalCode);
                if (u.mobile) setMobileNumber(u.mobile);
              }}
            />

            <NationalCodeInput
              value={nationalCode}
              onChange={setNationalCode}
              showErrors={showFormErrors}
            />

            <MobileInput
              value={mobileNumber}
              onChange={setMobileNumber}
              showErrors={showFormErrors}
            />

            <div className="surface rounded-2xl p-3.5 mb-4 border border-line/5 flex items-start gap-2.5 text-[11px] text-silver leading-5">
              <Info size={16} className="text-brand shrink-0 mt-0.5" />
              <span>
                یک درخواست گزارش اعتباری کامل ثبت می‌شود (نه استعلام‌های دانه‌دانه). خروجی PDF با سربرگ وام‌گرد آماده می‌شود.
              </span>
            </div>

            <ServicePriceBar
              priceToman={chargeToman}
              serviceTitle="اعتبارسنجی بانکی"
            />

            <VamButton loading={loading} onClick={handleStep1Submit}>
              ادامه و دریافت کد تأیید
            </VamButton>
          </div>
        )}

        {/* مرحله ۲: ورود کد تأیید ۵ رقمی */}
        {step === 2 && (
          <div className="surface rounded-[28px] border border-line/10 p-5 space-y-4 animate-in fade-in">
            <div className="rounded-2xl border border-brand/20 bg-brand/5 p-3.5 text-center">
              <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold text-brand">
                <ShieldCheck size={16} />
                <span>کد تأیید درخواست اعتبارسنجی به {fa(mobileNumber)} ارسال شد</span>
              </div>
              <p className="mt-1 text-[11px] text-silver">
                کد تأیید درخواست اعتبارسنجی را وارد کنید.
              </p>
            </div>

            <OtpInput
              key={otpKey}
              length={5}
              onComplete={handleOtpComplete}
              loading={loading}
              error={otpError || undefined}
            />

            {otpError && (
              <div className="flex items-center justify-center gap-1.5 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-400">
                <ShieldAlert size={15} />
                <span>{otpError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setStep(1)}
              className="w-full py-1.5 text-center text-xs font-bold text-silver hover:text-brand"
            >
              بازگشت و ویرایش اطلاعات
            </button>
          </div>
        )}

        {/* مرحله ۳: در حال آماده‌سازی گزارش (IN_PROGRESS) */}
        {step === 3 && (
          <div className="animate-in zoom-in-95 fade-in duration-400 space-y-4">
            <div className="surface p-5 rounded-[28px] border border-line/5 shadow-lg shadow-brand/5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-[15px] font-extrabold">
                  <Clock size={18} className="text-amber-500 animate-pulse" />
                  <span>در حال تهیه گزارش اعتباری</span>
                </div>
                {inquiryData?.level && (
                  <span className="rounded-lg bg-brand/10 px-2.5 py-1 text-[10px] font-extrabold text-brand">
                    سطح {LEVEL_LABELS[inquiryData.level]}
                  </span>
                )}
              </div>

              <div className="rounded-2xl bg-amber-500/5 border border-amber-500/15 p-4 mb-4">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-extrabold text-ink">
                    تهیه گزارش اعتباری کامل
                  </span>
                  <span className="font-black text-amber-500">
                    {fa(inquiryData?.progress ?? 15)}٪
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-line/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all duration-500"
                    style={{
                      width: `${Math.max(10, Math.min(100, inquiryData?.progress ?? 15))}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-silver mt-3 leading-5">
                  یک درخواست واحد در حال آماده‌سازی است؛ استعلام‌ها دانه‌دانه اجرا نمی‌شوند. چند لحظه صبر کنید.
                </p>
              </div>

              <InfoRow label="کد ملی" value={fa(nationalCode)} />
              <InfoRow
                label="شناسه گزارش"
                value={
                  <span className="font-mono text-[11px]" dir="ltr">
                    {assessmentId.slice(0, 14)}...
                  </span>
                }
              />
            </div>

            <VamButton
              loading={polling}
              onClick={() => fetchAssessmentStatus(assessmentId, pollAttempt)}
            >
              <span className="inline-flex items-center gap-2">
                <RefreshCw size={16} />
                <span>بررسی دستی وضعیت</span>
              </span>
            </VamButton>
          </div>
        )}

        {/* مرحله ۴: نتیجه نهایی گزارش (DONE) */}
        {step === 4 && inquiryData && (
          <div className="animate-in zoom-in-95 fade-in duration-500 space-y-4">
            {inquiryData.outputType === "pdf" ? (
              <div className="surface p-5 rounded-[28px] border border-line/5 shadow-lg shadow-brand/5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-[15px] font-extrabold">
                    <FileText size={18} className="text-brand" />
                    <span>گزارش اعتباری (PDF)</span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-500">
                    <ShieldCheck size={13} />
                    آماده دانلود
                  </span>
                </div>

                <div className="rounded-2xl bg-brand/10 border border-brand/20 p-5 text-center mb-4">
                  <FileText size={32} className="text-brand mx-auto mb-2" />
                  <div
                    className="text-xs font-extrabold text-ink font-mono break-all"
                    dir="ltr"
                  >
                    {inquiryData.fileName}
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand text-white px-5 py-2.5 text-xs font-extrabold active:scale-95 transition-transform"
                  >
                    <Download size={15} />
                    <span>دانلود فایل PDF گزارش</span>
                  </button>
                </div>

                {inquiryData.level && (
                  <InfoRow
                    label="سطح گزارش"
                    value={LEVEL_LABELS[inquiryData.level]}
                  />
                )}
                <InfoRow label="کد ملی" value={fa(nationalCode)} />
              </div>
            ) : (
              <>
                {/* کیلومترشمار سینک‌شده با امتیاز واقعی */}
                {inquiryData.data?.creditScore?.score !== undefined &&
                  inquiryData.data?.creditScore?.score !== "" && (
                  <div className="-mx-4">
                    <CreditGauge
                      filled
                      score={Number(inquiryData.data.creditScore.score) || 0}
                      grade={
                        inquiryData.data.creditScore.risk ||
                        inquiryData.data.creditScore.riskGrade
                      }
                    />
                  </div>
                )}

                <div className="surface p-5 rounded-[28px] border border-line/5 shadow-lg shadow-brand/5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2 text-[15px] font-extrabold">
                      <FileSpreadsheet size={18} className="text-brand" />
                      <span>نتیجه اعتبارسنجی</span>
                    </div>
                    {inquiryData.level && (
                      <span className="rounded-lg bg-brand/10 px-2.5 py-1 text-[10px] font-extrabold text-brand">
                        سطح {LEVEL_LABELS[inquiryData.level]}
                      </span>
                    )}
                  </div>

                  {(inquiryData.data?.user?.name ||
                    inquiryData.data?.user?.fullName) && (
                    <InfoRow
                      label="نام و نام خانوادگی"
                      value={
                        inquiryData.data.user.name ||
                        inquiryData.data.user.fullName ||
                        ""
                      }
                    />
                  )}
                  <InfoRow label="کد ملی" value={fa(nationalCode)} />
                  <InfoRow label="شماره موبایل" value={fa(mobileNumber)} />
                </div>

                <button
                  type="button"
                  onClick={() => setShowMoreDetails((v) => !v)}
                  className="w-full rounded-2xl border border-line/15 bg-tile/35 px-4 py-3 text-xs font-extrabold text-brand active:scale-[0.99] transition-transform"
                >
                  {showMoreDetails
                    ? "پنهان‌کردن توضیحات بیشتر"
                    : "نمایش توضیحات بیشتر"}
                </button>

                {/* خلاصه تسهیلات */}
                {showMoreDetails && inquiryData.data && (
                  <div className="surface p-5 rounded-[28px] border border-line/5 shadow-sm">
                    <div className="flex items-center gap-2 text-[15px] font-extrabold mb-3">
                      <Landmark size={18} className="text-brand" />
                      <span>خلاصه وضعیت تسهیلات</span>
                    </div>
                    <InfoRow
                      label="مجموع کل تسهیلات"
                      value={formatRial(
                        pickNonEmpty(
                          inquiryData.data.facilityTotalAmount,
                          fallbackFacilityTotal,
                        ),
                      )}
                    />
                    <InfoRow
                      label="مانده بدهی کل"
                      value={formatRial(
                        pickNonEmpty(
                          inquiryData.data.facilityDebtTotalAmount,
                          fallbackFacilityDebt,
                        ),
                      )}
                    />
                    <InfoRow
                      label="پرداخت‌شده تقریبی اصل تسهیلات"
                      value={formatRial(
                        fallbackFacilityTotal !== undefined &&
                          fallbackFacilityDebt !== undefined
                          ? Math.max(0, fallbackFacilityTotal - fallbackFacilityDebt)
                          : undefined,
                      )}
                    />
                    <InfoRow
                      label="مانده سررسید گذشته"
                      value={formatRial(
                        pickNonEmpty(
                          inquiryData.data.facilityPastExpiredTotalAmount,
                          fallbackFacilityPast,
                        ),
                      )}
                    />
                    <InfoRow
                      label="مانده معوق"
                      value={formatRial(
                        pickNonEmpty(
                          inquiryData.data.facilityDeferredTotalAmount,
                          fallbackFacilityDeferred,
                        ),
                      )}
                    />
                    <InfoRow
                      label="مانده مشکوک‌الوصول"
                      value={formatRial(
                        pickNonEmpty(
                          inquiryData.data.facilitySuspiciousTotalAmount,
                          fallbackFacilitySuspicious,
                        ),
                      )}
                    />
                  </div>
                )}

                {/* جزئیات تسهیلات به تفکیک بانک */}
                {showMoreDetails && facilities.length > 0 && (
                  <div className="surface p-5 rounded-[28px] border border-line/5 shadow-sm">
                    <div className="flex items-center gap-2 text-[15px] font-extrabold mb-3">
                      <Landmark size={18} className="text-brand" />
                      <span>جزئیات مانده و معوقه (به تفکیک بانک)</span>
                    </div>
                    <div className="space-y-2">
                      {facilities.map((f, idx) => (
                        <div
                          key={`fac-bank-${idx}`}
                          className="rounded-2xl border border-line/10 bg-tile/35 p-3"
                        >
                          <div className="mb-2 text-xs font-extrabold text-brand">
                            {f.bankName || "بانک نامشخص"}
                          </div>
                          <div className="grid grid-cols-1 gap-1.5 text-[11px] text-silver">
                            <InfoRow
                              label="مانده بدهی"
                              value={formatRial(
                                pickNonEmpty(
                                  f.FacilityDebtorTotalAmount,
                                  f.debtorTotalAmount,
                                ),
                              )}
                            />
                            <InfoRow
                              label="سررسید گذشته"
                              value={formatRial(
                                pickNonEmpty(
                                  f.FacilityPastExpiredAmount,
                                  f.pastExpiredAmount,
                                ),
                              )}
                            />
                            <InfoRow
                              label="معوق"
                              value={formatRial(
                                pickNonEmpty(
                                  f.FacilityDeferredAmount,
                                  f.deferredAmount,
                                ),
                              )}
                            />
                            <InfoRow
                              label="مشکوک‌الوصول"
                              value={formatRial(
                                pickNonEmpty(
                                  f.FacilitySuspiciousAmount,
                                  f.suspiciousAmount,
                                ),
                              )}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* خلاصه ضمانت‌ها */}
                {showMoreDetails &&
                  (inquiryData.data?.guaranteeTotalAmount !== undefined ||
                  guarantees.length > 0) && (
                  <div className="surface p-5 rounded-[28px] border border-line/5 shadow-sm">
                    <div className="flex items-center gap-2 text-[15px] font-extrabold mb-3">
                      <TrendingUp size={18} className="text-brand" />
                      <span>خلاصه تعهدات و ضمانت‌ها</span>
                    </div>
                    <InfoRow
                      label="مجموع مبلغ ضمانت‌ها"
                      value={formatRial(
                        pickNonEmpty(
                          inquiryData.data?.guaranteeTotalAmount,
                          fallbackGuaranteeTotal,
                        ),
                      )}
                    />
                    <InfoRow
                      label="مانده بدهی ضمانت‌ها"
                      value={formatRial(
                        pickNonEmpty(
                          inquiryData.data?.guaranteeDebtTotalAmount,
                          fallbackGuaranteeDebt,
                        ),
                      )}
                    />
                    <InfoRow
                      label="سررسید گذشته ضمانت‌ها"
                      value={formatRial(
                        pickNonEmpty(
                          inquiryData.data?.guaranteePastExpiredTotalAmount,
                          fallbackGuaranteePast,
                        ),
                      )}
                    />
                  </div>
                )}

                {/* سیگنال‌های مثبت و هشدارها */}
                {showMoreDetails &&
                  ((inquiryData.data?.positiveSignalList?.length ?? 0) > 0 ||
                  (inquiryData.data?.attentionSignalList?.length ?? 0) > 0) && (
                  <div className="surface p-5 rounded-[28px] border border-line/5 shadow-sm space-y-3">
                    {inquiryData.data?.positiveSignalList?.map((sig, idx) => (
                      <div
                        key={`pos-${idx}`}
                        className="rounded-2xl bg-emerald-500/5 border border-emerald-500/15 p-3 flex items-start gap-2.5 text-xs font-bold text-emerald-600"
                      >
                        <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                        <span>{sig.title || sig.description}</span>
                      </div>
                    ))}

                    {inquiryData.data?.attentionSignalList?.map((sig, idx) => (
                      <div
                        key={`att-${idx}`}
                        className="rounded-2xl bg-amber-500/5 border border-amber-500/15 p-3 flex items-start gap-2.5 text-xs font-bold text-amber-600"
                      >
                        <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                        <span>{sig.title || sig.description}</span>
                      </div>
                    ))}
                  </div>
                )}

                <VamButton
                  onClick={() =>
                    openCreditReportPdf(
                      reportPayload || {
                        assessmentId,
                        data: inquiryData?.data,
                      },
                    )
                  }
                >
                  <span className="inline-flex items-center gap-2">
                    <Download size={16} />
                    <span>دانلود / چاپ گزارش کامل (PDF)</span>
                  </span>
                </VamButton>

                <ResultExport
                  title="گزارش اعتبارسنجی بانکی"
                  fileName={`credit-report-${nationalCode}`}
                  rows={[
                    { label: "کد ملی", value: fa(nationalCode) },
                    { label: "شماره موبایل", value: fa(mobileNumber) },
                    {
                      label: "امتیاز اعتباری",
                      value: `${fa(inquiryData.data?.creditScore?.score ?? 0)} از ۹۰۰`,
                    },
                    {
                      label: "رتبه اعتباری",
                      value:
                        inquiryData.data?.creditScore?.risk ||
                        inquiryData.data?.creditScore?.riskGrade ||
                        "—",
                    },
                  ]}
                />
              </>
            )}

            <VamButton onClick={() => router.push("/profile/credit")}>
              مشاهده در پروفایل اعتباری و نمودار پیشرفت
            </VamButton>

            <button
              onClick={resetForm}
              className="w-full bg-tile text-ink rounded-xl py-3.5 text-sm font-bold active:scale-95 transition-transform"
            >
              اعتبارسنجی جدید
            </button>
          </div>
        )}
      </div>

      {GateSheets}
    </div>
  );
}