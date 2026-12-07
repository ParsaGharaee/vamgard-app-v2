"use client";
import { useState } from "react";
import {
  Landmark,
  ShieldAlert,
  ShieldCheck,
  AlertCircle,
  Calendar,
  Hash,
  Wallet,
} from "lucide-react";
import { InfoRow, ServiceHeader, VamButton } from "../shared";
import {
  NationalCodeInput,
  isValidNationalCode,
} from "../shared/inputs/NationalCodeInput";
import { MobileInput, isValidMobile } from "../shared/inputs/MobileInput";
import { OtpInput } from "../shared/inputs/OtpInput";
import { fa, toEnDigits } from "@/src/lib/format";
import { authorizeSms, inquireRaw, verifySms } from "@/src/lib/finnotech/api-client";
import { rememberPersonNationalCode } from "@/src/lib/profileIdentity";

interface FacilityItem {
  bankCode?: string;
  branchCode?: string;
  branchDescription?: string;
  pastExpiredAmount?: string;
  deferredAmount?: string;
  suspiciousAmount?: string;
  debtorTotalAmount?: string;
  type?: string;
  amountOrginal?: string;
  benefitAmount?: string;
  FacilityBankCode?: string;
  FacilityBranchCode?: string;
  FacilityBranch?: string;
  FacilityRequestNo?: string;
  FacilityRequestType?: string;
  FacilityCurrencyCode?: string;
  FacilityPastExpiredAmount?: string;
  FacilityDeferredAmount?: string;
  FacilitySuspiciousAmount?: string;
  FacilityDebtorTotalAmount?: string;
  FacilityType?: string;
  FacilityStatus?: string;
  FacilityAmountOrginal?: string;
  FacilityBenefitAmount?: string;
  FacilitySetDate?: string;
  FacilityEndDate?: string;
  FacilityAmountObligation?: string;
  FacilityGroup?: string;
  FacilityMoratoriumDate?: string;
}

interface FacilityInquiryResult {
  user: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  facilityTotalAmount: string;
  facilityDebtTotalAmount: string;
  facilityPastExpiredTotalAmount: string;
  facilityDeferredTotalAmount: string;
  facilitySuspiciousTotalAmount: string;
  dishonored?: string;
  facilityList: FacilityItem[];
}

const SERVICE_ID =
  "credit-v2-clients-client-id-users-user-sms-facility-inquiry-get-inquiry-get";

const parseAmount = (val?: string | number | null) => {
  if (val === undefined || val === null || val === "") return 0;
  const normalized = toEnDigits(String(val)).replace(/[,\s]/g, "");
  const num = Number(normalized);
  return Number.isFinite(num) ? num : 0;
};

const formatRial = (val?: string | number | null) =>
  `${fa(parseAmount(val).toLocaleString("en-US"))} ریال`;

const formatCompactJalali = (raw?: string) => {
  if (!raw || raw === "0") return "—";
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 8) {
    return fa(`${digits.slice(0, 4)}/${digits.slice(4, 6)}/${digits.slice(6, 8)}`);
  }
  return fa(raw);
};

const pick = (...values: unknown[]) =>
  values.find((v) => v !== undefined && v !== null && String(v).trim() !== "");

const scoreFacilityPayload = (payload: any): number => {
  const core = payload?.data && typeof payload.data === "object" ? payload.data : payload;
  const listRaw = core?.facilityList ?? core?.FacilityList ?? core?.facilities ?? [];
  const list = Array.isArray(listRaw) ? listRaw.length : 0;
  const total = parseAmount(payload?.facilityTotalAmount);
  const debt = parseAmount(payload?.facilityDebtTotalAmount);
  const past = parseAmount(payload?.facilityPastExpiredTotalAmount);
  const deferred = parseAmount(payload?.facilityDeferredTotalAmount);
  const suspicious = parseAmount(payload?.facilitySuspiciousTotalAmount);
  return list * 10 + (total > 0 ? 5 : 0) + (debt > 0 ? 4 : 0) + (past > 0 ? 3 : 0) + (deferred > 0 ? 3 : 0) + (suspicious > 0 ? 3 : 0);
};

export default function FacilityInquiryFlow() {
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState("");
  const [showFormErrors, setShowFormErrors] = useState(false);

  const [userNid, setUserNid] = useState("");
  const [mobile, setMobile] = useState("");
  const [smsTrackId, setSmsTrackId] = useState("");
  const [otpKey, setOtpKey] = useState(0);
  const [otpError, setOtpError] = useState("");
  const [result, setResult] = useState<FacilityInquiryResult | null>(null);
  const [trackId, setTrackId] = useState("");
  const [debugSmsPayload, setDebugSmsPayload] = useState<unknown>(null);
  const [debugFallbackPayload, setDebugFallbackPayload] = useState<unknown>(null);
  const [debugChosenSource, setDebugChosenSource] = useState<"sms" | "fallback">("sms");
  const normalizedNid = toEnDigits(userNid || "").trim();
  const normalizedMobile = toEnDigits(mobile || "").trim();

  const handleSendOtp = async () => {
    setGeneralError("");
    setOtpError("");
    setShowFormErrors(true);

    if (!isValidNationalCode(normalizedNid) || !isValidMobile(normalizedMobile)) return;

    setLoading(true);
    try {
      const auth = await authorizeSms(SERVICE_ID, normalizedMobile);
      if (!auth?.ok) {
        throw new Error(
          (typeof auth?.error === "string" && auth.error) ||
            "ارسال کد تایید پیامکی ناموفق بود.",
        );
      }
      setSmsTrackId(String(auth.result?.trackId || auth.result?.smsTrackId || ""));
      setShowFormErrors(false);
      setStep(2);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : "خطا در ارسال کد تایید.";
      setGeneralError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpComplete = async (code: string) => {
    if (code.length < 4) return;
    setGeneralError("");
    setOtpError("");
    setLoading(true);
    try {
      const verified = await verifySms({
        serviceId: SERVICE_ID,
        mobile: normalizedMobile,
        otp: code,
        trackId: smsTrackId || undefined,
        nid: normalizedNid,
        nationalCode: normalizedNid,
      });
      if (!verified?.ok) {
        setOtpError(
          (typeof verified?.error === "string" && verified.error) ||
            "کد تایید اشتباه است.",
        );
        setOtpKey((k) => k + 1);
        return;
      }
      void rememberPersonNationalCode(normalizedNid, {
        contextMobile: normalizedMobile,
      });
      const smsAccessToken =
        (typeof verified.accessToken === "string" && verified.accessToken) ||
        (typeof verified.result?.accessToken === "string" &&
          verified.result.accessToken) ||
        undefined;

      const live = await inquireRaw({
        method: "GET",
        path: "/credit/v2/clients/{clientId}/users/{user}/sms/facilityInquiry",
        pathParams: { user: String(normalizedNid) },
        serviceId: SERVICE_ID,
        scope: "credit:sms-facility-inquiry:get",
        accessToken: smsAccessToken,
      });
      if (!live.ok) {
        throw new Error(
          typeof live.error === "string" ? live.error : "خطا در استعلام فینوتک",
        );
      }
      let payload = (live.result as any)?.result ?? (live.result as any) ?? {};
      let chosenTrackId = String(live.trackId || payload.trackingCode || "");
      let chosenSource: "sms" | "fallback" = "sms";
      setDebugSmsPayload(payload);
      setDebugFallbackPayload(null);

      // Some users receive empty data on sms inquiry; fallback to generic endpoint and keep richer response.
      const fallback = await inquireRaw({
        method: "GET",
        path: "/credit/v2/clients/{clientId}/users/{user}/facilityInquiry",
        pathParams: { user: String(normalizedNid) },
      });
      if (fallback.ok) {
        const fallbackPayload =
          (fallback.result as any)?.result ?? (fallback.result as any) ?? {};
        setDebugFallbackPayload(fallbackPayload);
        if (scoreFacilityPayload(fallbackPayload) > scoreFacilityPayload(payload)) {
          payload = fallbackPayload;
          chosenSource = "fallback";
          chosenTrackId = String(
            fallback.trackId || fallbackPayload.trackingCode || chosenTrackId,
          );
        }
      }
      setDebugChosenSource(chosenSource);

      setTrackId(chosenTrackId);
      const core =
        payload?.data && typeof payload.data === "object" ? payload.data : payload;

      const name = String(
        pick(
          core.name,
          core.fullName,
          [core.firstName, core.lastName].filter(Boolean).join(" ").trim(),
        ) || "—",
      );
      const normalizedFacilityList = Array.isArray(
        core.facilityList ?? core.FacilityList ?? core.facilities,
      )
        ? (core.facilityList ?? core.FacilityList ?? core.facilities)
        : [];

      setResult({
        ...(core as FacilityInquiryResult),
        name,
        user: String(
          pick(core.user, core.nid, core.nationalCode, normalizedNid) ||
            normalizedNid,
        ),
        facilityTotalAmount: String(
          pick(core.facilityTotalAmount, core.totalFacilityAmount, 0) || "0",
        ),
        facilityDebtTotalAmount: String(
          pick(core.facilityDebtTotalAmount, core.totalDebtAmount, 0) || "0",
        ),
        facilityPastExpiredTotalAmount: String(
          pick(core.facilityPastExpiredTotalAmount, core.totalPastExpiredAmount, 0) || "0",
        ),
        facilityDeferredTotalAmount: String(
          pick(core.facilityDeferredTotalAmount, core.totalDeferredAmount, 0) || "0",
        ),
        facilitySuspiciousTotalAmount: String(
          pick(core.facilitySuspiciousTotalAmount, core.totalSuspiciousAmount, 0) || "0",
        ),
        dishonored: String(pick(core.dishonored, core.badDebtorStatus, "") || ""),
        facilityList: normalizedFacilityList,
      });
      setShowFormErrors(false);
      setStep(1);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : "خطا در استعلام تسهیلات بانکی. لطفاً مجدداً تلاش کنید.";
      setGeneralError(message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setUserNid("");
    setMobile("");
    setSmsTrackId("");
    setOtpError("");
    setOtpKey(0);
    setResult(null);
    setDebugSmsPayload(null);
    setDebugFallbackPayload(null);
    setDebugChosenSource("sms");
    setTrackId("");
    setShowFormErrors(false);
    setGeneralError("");
  };

  const facilities = result?.facilityList ?? [];
  const hasDishonored = Boolean(result?.dishonored?.trim());
  const hasTotalOverdue = result
    ? parseAmount(result.facilityPastExpiredTotalAmount) > 0 ||
      parseAmount(result.facilityDeferredTotalAmount) > 0 ||
      parseAmount(result.facilitySuspiciousTotalAmount) > 0
    : false;

  return (
    <div className="bg-bg min-h-screen text-ink pb-10">
      <ServiceHeader title="استعلام تسهیلات" />

      <div className="px-4 mt-6">
        {generalError && !result && (
          <div className="bg-red-500/10 text-red-500 text-xs font-bold p-3.5 rounded-2xl mb-5 text-right flex items-center gap-2 animate-in fade-in">
            <ShieldAlert size={18} />
            {generalError}
          </div>
        )}

        {/* فرم ورودی */}
        {!result && step === 1 && (
          <div className="animate-in slide-in-from-right-4 fade-in duration-300">
            <p className="text-xs text-silver leading-6 mb-6 text-right px-1">
              کد ملی و شماره موبایل مالک همان کد ملی را وارد کنید تا کد تایید ارسال و استعلام تسهیلات با دسترسی کامل انجام شود.
            </p>

            <NationalCodeInput
              value={userNid}
              onChange={setUserNid}
              showErrors={showFormErrors}
            />
            <MobileInput
              value={mobile}
              onChange={setMobile}
              showErrors={showFormErrors}
            />

            <div className="mt-6">
              <VamButton loading={loading} onClick={handleSendOtp}>
                دریافت کد تایید و ادامه
              </VamButton>
            </div>
          </div>
        )}

        {!result && step === 2 && (
          <div className="surface rounded-[28px] border border-line/10 p-5 space-y-4 animate-in fade-in">
            <div className="rounded-2xl border border-brand/20 bg-brand/5 p-3.5 text-center">
              <div className="text-xs font-extrabold text-brand">
                کد تایید به {fa(mobile)} ارسال شد
              </div>
              <p className="mt-1 text-[11px] text-silver">
                کد تایید را وارد کنید تا استعلام تسهیلات انجام شود.
              </p>
            </div>

            <OtpInput
              key={otpKey}
              length={5}
              onComplete={handleOtpComplete}
              loading={loading}
              error={otpError || undefined}
            />

            <button
              type="button"
              onClick={() => {
                setStep(1);
                setOtpError("");
                setGeneralError("");
              }}
              className="w-full py-1.5 text-center text-xs font-bold text-silver hover:text-brand"
            >
              بازگشت و ویرایش اطلاعات
            </button>
          </div>
        )}

        {/* نمایش نتیجه */}
        {result && (
          <div className="animate-in zoom-in-95 fade-in duration-500 space-y-4">
            {/* کارت خلاصه وضعیت تسهیلات */}
            <div className="surface p-5 rounded-[28px] border border-line/5 shadow-lg shadow-brand/5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-[15px] font-extrabold">
                  <Wallet size={18} className="text-brand" />
                  <span>خلاصه وضعیت تسهیلات</span>
                </div>
                <span className="text-[11px] font-bold text-silver" dir="ltr">
                  #{trackId.slice(0, 10).toUpperCase()}
                </span>
              </div>

              {/* باکس وضعیت خوش‌حسابی / بدحسابی */}
              <div
                className={`p-4 rounded-2xl mb-4 flex items-center gap-3 border ${
                  hasDishonored || hasTotalOverdue
                    ? "bg-red-500/5 border-red-500/15 text-red-500"
                    : "bg-emerald-500/5 border-emerald-500/15 text-emerald-500"
                }`}
              >
                {hasDishonored || hasTotalOverdue ? (
                  <AlertCircle size={26} className="shrink-0" />
                ) : (
                  <ShieldCheck size={26} className="shrink-0" />
                )}
                <div>
                  <div className="text-sm font-extrabold">
                    {hasDishonored
                      ? `وضعیت بدحسابی: ${result.dishonored}`
                      : hasTotalOverdue
                        ? "دارای مانده سررسید گذشته یا معوق"
                        : "بدون بدحسابی و معوقه"}
                  </div>
                  <div className="text-[11px] font-bold opacity-85 mt-0.5">
                    تعداد تسهیلات ثبت‌شده: {fa(facilities.length)} فقره
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 mb-4">
                <div className="rounded-2xl bg-brand/5 border border-brand/15 p-3 text-center">
                  <div className="text-[10px] font-bold text-silver">
                    مجموع تسهیلات
                  </div>
                  <div className="text-xs font-black text-brand mt-1.5">
                    {formatRial(result.facilityTotalAmount)}
                  </div>
                </div>

                <div className="rounded-2xl bg-amber-500/5 border border-amber-500/15 p-3 text-center">
                  <div className="text-[10px] font-bold text-silver">
                    مجموع مانده بدهی
                  </div>
                  <div className="text-xs font-black text-amber-600 mt-1.5">
                    {formatRial(result.facilityDebtTotalAmount)}
                  </div>
                </div>
              </div>

              <InfoRow label="نام و نام خانوادگی" value={result.name || "—"} />
              <InfoRow label="کد ملی" value={fa(result.user)} />
              <InfoRow
                label="مانده سررسید گذشته"
                value={formatRial(result.facilityPastExpiredTotalAmount)}
              />
              <InfoRow
                label="مانده معوق"
                value={formatRial(result.facilityDeferredTotalAmount)}
              />
              <InfoRow
                label="مانده مشکوک‌الوصول"
                value={formatRial(result.facilitySuspiciousTotalAmount)}
              />
            </div>

            {/* لیست تسهیلات */}
            {facilities.length === 0 ? (
              <div className="surface rounded-3xl p-6 flex flex-col items-center gap-2 text-emerald-500">
                <ShieldCheck size={32} />
                <span className="text-sm font-extrabold">
                  تسهیلات فعالی برای این کد ملی ثبت نشده است
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                {facilities.map((item, idx) => {
                  const branchName =
                    item.FacilityBranch ||
                    item.branchDescription ||
                    `بانک کد ${fa(item.FacilityBankCode || item.bankCode || "—")}`;
                  const branchCode = item.FacilityBranchCode || item.branchCode;
                  const originalAmt =
                    item.FacilityAmountOrginal ?? item.amountOrginal;
                  const debtorAmt =
                    item.FacilityDebtorTotalAmount ?? item.debtorTotalAmount;
                  const benefitAmt =
                    item.FacilityBenefitAmount ?? item.benefitAmount;
                  const pastExpiredAmt =
                    item.FacilityPastExpiredAmount ?? item.pastExpiredAmount;
                  const deferredAmt =
                    item.FacilityDeferredAmount ?? item.deferredAmount;
                  const suspiciousAmt =
                    item.FacilitySuspiciousAmount ?? item.suspiciousAmount;

                  const itemHasOverdue =
                    parseAmount(pastExpiredAmt) > 0 ||
                    parseAmount(deferredAmt) > 0 ||
                    parseAmount(suspiciousAmt) > 0;

                  return (
                    <div
                      key={`${item.FacilityRequestNo || idx}-${idx}`}
                      className="surface p-5 rounded-[26px] border border-line/5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2 pb-3 mb-2 border-b border-line/10">
                        <div className="flex items-center gap-2.5">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                            <Landmark size={18} />
                          </span>
                          <div>
                            <div className="text-sm font-extrabold text-ink">
                              {branchName}
                            </div>
                            <div className="text-[11px] text-silver mt-0.5">
                              {branchCode ? `کد شعبه: ${fa(branchCode)}` : ""}
                              {item.FacilityGroup
                                ? ` · ${item.FacilityGroup}`
                                : ""}
                            </div>
                          </div>
                        </div>

                        {item.FacilityStatus && (
                          <span
                            className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-extrabold ${
                              itemHasOverdue
                                ? "bg-red-500/10 text-red-500"
                                : "bg-emerald-500/10 text-emerald-500"
                            }`}
                          >
                            {item.FacilityStatus}
                          </span>
                        )}
                      </div>

                      <InfoRow
                        label="اصل مبلغ تسهیلات"
                        value={formatRial(originalAmt)}
                      />
                      <InfoRow
                        label="مانده کل بدهی"
                        value={
                          <span className="font-extrabold text-ink">
                            {formatRial(debtorAmt)}
                          </span>
                        }
                      />
                      <InfoRow
                        label="مبلغ سود"
                        value={formatRial(benefitAmt)}
                      />
                      <InfoRow
                        label="مانده سررسید گذشته"
                        value={formatRial(pastExpiredAmt)}
                      />
                      <InfoRow
                        label="مانده معوقه"
                        value={formatRial(deferredAmt)}
                      />
                      <InfoRow
                        label="مانده مشکوک‌الوصول"
                        value={formatRial(suspiciousAmt)}
                      />
                      {parseAmount(item.FacilityAmountObligation) > 0 && (
                        <InfoRow
                          label="مبلغ وجه التزام"
                          value={formatRial(item.FacilityAmountObligation)}
                        />
                      )}
                      {item.FacilitySetDate && (
                        <InfoRow
                          label="تاریخ تنظیم قرارداد"
                          value={
                            <span className="inline-flex items-center gap-1">
                              <Calendar size={13} className="text-silver" />
                              {formatCompactJalali(item.FacilitySetDate)}
                            </span>
                          }
                        />
                      )}
                      {item.FacilityEndDate && (
                        <InfoRow
                          label="تاریخ سررسید نهایی"
                          value={
                            <span className="inline-flex items-center gap-1">
                              <Calendar size={13} className="text-silver" />
                              {formatCompactJalali(item.FacilityEndDate)}
                            </span>
                          }
                        />
                      )}
                      {item.FacilityRequestNo && (
                        <InfoRow
                          label="شماره درخواست"
                          value={
                            <span
                              className="inline-flex items-center gap-1 font-mono text-[11px]"
                              dir="ltr"
                            >
                              <Hash size={12} className="text-silver" />
                              {fa(item.FacilityRequestNo)}
                            </span>
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <button
              onClick={resetForm}
              className="w-full bg-tile text-ink rounded-xl py-3.5 text-sm font-bold active:scale-95 transition-transform"
            >
              استعلام جدید
            </button>

            <details className="surface rounded-2xl p-4 border border-line/10">
              <summary className="cursor-pointer text-xs font-extrabold text-silver">
                نمایش داده خام پاسخ فینوتک (برای عیب‌یابی)
              </summary>
              <div className="mt-3 space-y-3 text-[11px]">
                <div className="text-silver">
                  منبع انتخاب‌شده:{" "}
                  <span className="font-extrabold text-brand">
                    {debugChosenSource === "sms" ? "sms/facilityInquiry" : "facilityInquiry"}
                  </span>
                </div>
                <div>
                  <div className="mb-1 text-silver font-bold">خروجی پیامکی:</div>
                  <pre dir="ltr" className="overflow-auto rounded-xl bg-black/20 p-2 text-[10px] leading-5 text-ink">
                    {JSON.stringify(debugSmsPayload, null, 2)}
                  </pre>
                </div>
                <div>
                  <div className="mb-1 text-silver font-bold">خروجی معمولی (fallback):</div>
                  <pre dir="ltr" className="overflow-auto rounded-xl bg-black/20 p-2 text-[10px] leading-5 text-ink">
                    {JSON.stringify(debugFallbackPayload, null, 2)}
                  </pre>
                </div>
              </div>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}
