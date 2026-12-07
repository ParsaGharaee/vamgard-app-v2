"use client";
import { useState } from "react";
import { CreditCard, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import { InfoRow, ServiceHeader, VamButton } from "../shared";
import {
  CardNumberInput,
  isValidCardNumber,
} from "../shared/inputs/CardNumberInput";
import { MobileInput, isValidMobile } from "../shared/inputs/MobileInput";
import { fa } from "@/src/lib/format";
import { inquireRaw, inquireService } from "@/src/lib/finnotech/api-client";

interface MobileCardVerificationResult {
  isValid: boolean | string;
}
const SERVICE_ID = "kyc-mobile-card-verification-post";

const formatCard = (card: string) =>
  card.replace(/(\d{4})(?=\d)/g, "$1 - ");

const asBool = (value: unknown): boolean => {
  if (value === true) return true;
  const s = String(value || "").toLowerCase().trim();
  return s === "true" || s === "yes" || s === "valid" || s === "matched";
};

export default function MobileCardVerificationFlow() {
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState("");
  const [showFormErrors, setShowFormErrors] = useState(false);

  const [card, setCard] = useState("");
  const [mobile, setMobile] = useState("");
  const [result, setResult] = useState<MobileCardVerificationResult | null>(
    null
  );
  const [trackId, setTrackId] = useState("");

  const handleInquiry = async () => {
    setGeneralError("");
    setShowFormErrors(true);

    if (!isValidCardNumber(card) || !isValidMobile(mobile)) return;

    setLoading(true);
    try {
      let live = await inquireService(SERVICE_ID, {
        card: String(card),
        mobile: String(mobile),
      });
      // Some client configs expect alternate body keys.
      if (!live.ok) {
        const rawAlt = await inquireRaw({
          method: "POST",
          path: "/kyc/v2/clients/{clientId}/mobileCardVerification",
          body: {
            cardNumber: String(card),
            mobileNumber: String(mobile),
          },
          scope: "kyc:mobile-card-verification:post",
          serviceId: SERVICE_ID,
        });
        if (rawAlt.ok) live = rawAlt;
      }
      if (!live.ok) {
        throw new Error(
          typeof live.error === "string" ? live.error : "خطا در استعلام فینوتک",
        );
      }
      const payload = (live.result as any)?.result ?? (live.result as any) ?? {};
      setTrackId(String(live.trackId || payload.trackingCode || ""));
      setResult({
        isValid: payload.isValid ?? payload.valid ?? payload.matched ?? false,
      });
      setShowFormErrors(false);
    } catch (e) {
      setGeneralError(
        e instanceof Error
          ? e.message
          : "خطا در استعلام تطبیق شماره کارت و شماره موبایل. لطفاً مجدداً تلاش کنید."
      );
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setCard("");
    setMobile("");
    setResult(null);
    setTrackId("");
    setShowFormErrors(false);
    setGeneralError("");
  };

  return (
    <div className="bg-bg min-h-screen text-ink pb-10">
      <ServiceHeader title="تطبیق کارت و موبایل" />

      <div className="px-4 mt-6">
        {generalError && !result && (
          <div className="bg-red-500/10 text-red-500 text-xs font-bold p-3.5 rounded-2xl mb-5 text-right flex items-center gap-2 animate-in fade-in">
            <ShieldAlert size={18} />
            {generalError}
          </div>
        )}

        {/* فرم ورودی */}
        {!result && (
          <div className="animate-in slide-in-from-right-4 fade-in duration-300">
            <p className="text-xs text-silver leading-6 mb-6 text-right px-1">
              شماره کارت ۱۶ رقمی و شماره موبایل را وارد کنید تا انطباق مالکیت کارت بانکی با شماره موبایل بررسی شود.
            </p>

            <CardNumberInput
              value={card}
              onChange={setCard}
              showErrors={showFormErrors}
            />

            <MobileInput
              value={mobile}
              onChange={setMobile}
              showErrors={showFormErrors}
            />

            <div className="mt-6">
              <VamButton loading={loading} onClick={handleInquiry}>
                بررسی تطبیق کارت و موبایل
              </VamButton>
            </div>
          </div>
        )}

        {/* نمایش نتیجه */}
        {result && (
          <div className="animate-in zoom-in-95 fade-in duration-500 space-y-4">
            <div className="surface p-5 rounded-[28px] border border-line/5 shadow-lg shadow-brand/5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-[15px] font-extrabold">
                  <CreditCard size={18} className="text-brand" />
                  <span>نتیجه تطبیق کارت و موبایل</span>
                </div>
                <span className="text-[11px] font-bold text-silver" dir="ltr">
                  #{trackId.split("-")[0].toUpperCase()}
                </span>
              </div>

              {/* باکس نتیجه تطبیق */}
              <div
                className={`p-5 rounded-2xl mb-5 flex flex-col items-center justify-center gap-2 text-center border ${
                  asBool(result.isValid)
                    ? "bg-emerald-500/5 border-emerald-500/15 text-emerald-500"
                    : "bg-red-500/5 border-red-500/15 text-red-500"
                }`}
              >
                {asBool(result.isValid) ? (
                  <ShieldCheck size={34} />
                ) : (
                  <ShieldX size={34} />
                )}
                <div className="text-base font-black">
                  {asBool(result.isValid)
                    ? "شماره کارت و موبایل مطابقت دارند"
                    : "شماره کارت و موبایل مطابقت ندارند"}
                </div>
                <div className="text-[11px] font-bold opacity-85">
                  {asBool(result.isValid)
                    ? "این شماره کارت متعلق به مالک شماره موبایل وارد شده است."
                    : "مالکیت این شماره کارت با شماره موبایل وارد شده هم‌خوانی ندارد."}
                </div>
              </div>

              <InfoRow
                label="شماره کارت"
                value={
                  <span className="font-mono text-xs" dir="ltr">
                    {fa(formatCard(card))}
                  </span>
                }
              />
              <InfoRow label="شماره موبایل" value={fa(mobile)} />
              <InfoRow
                label="وضعیت انطباق"
                value={
                  <span
                    className={`font-extrabold ${
                      asBool(result.isValid) ? "text-emerald-500" : "text-red-500"
                    }`}
                  >
                    {asBool(result.isValid) ? "تایید شده" : "عدم تطابق"}
                  </span>
                }
              />
            </div>

            <button
              onClick={resetForm}
              className="w-full bg-tile text-ink rounded-xl py-3.5 text-sm font-bold active:scale-95 transition-transform"
            >
              استعلام جدید
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
