"use client";

import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, ShieldAlert, ShieldCheck, Smartphone, X } from "lucide-react";
import { MobileInput, isValidMobile } from "@/src/components/services/shared/inputs/MobileInput";
import { OtpInput } from "@/src/components/services/shared/inputs/OtpInput";
import { VamButton } from "@/src/components/services/shared";
import { fa } from "@/src/lib/format";
import { clearSession, loadSession, saveSession, type AppUser } from "@/src/lib/session";
import { gatewayFetch } from "@/src/lib/gateway/client";
import { syncWalletFromGateway } from "@/src/lib/walletLive";
import { replaceCreditHistoryFromServer, replaceServiceHistoryFromServer } from "@/src/lib/historyStore";
import { hydrateSessionFromVault } from "@/src/lib/profileIdentity";
import { syncAccountFromGateway } from "@/src/lib/accountSync";

type Props = {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  onSuccess?: (user: AppUser) => void;
  /** @deprecated Name is no longer collected at login/register. */
  defaultName?: string;
  /** When true, sheet cannot be dismissed until OTP succeeds. */
  required?: boolean;
};

export function LoginSheet({
  open,
  onClose,
  title = "ورود یا ثبت‌نام در وامگرد",
  subtitle = "شماره موبایل خود را وارد کنید تا کد تأیید برای شما ارسال شود.",
  onSuccess,
  required = false,
}: Props) {
  const [step, setStep] = useState<"phone" | "otp" | "success">("phone");
  const [mobile, setMobile] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [otpKey, setOtpKey] = useState(0);
  const [digitCount, setDigitCount] = useState(5);

  useEffect(() => {
    if (!open) {
      setStep("phone");
      setShowErrors(false);
      setError(null);
      setLoading(false);
      setOtpKey(0);
      setMobile("");
    } else {
      setMobile("");
    }
  }, [open]);

  if (!open) return null;

  const handleSendOtp = async () => {
    setShowErrors(true);
    setError(null);
    if (!isValidMobile(mobile)) return;

    setLoading(true);
    const res = await gatewayFetch<{ digitCount?: number; cooldownSeconds?: number }>(
      "auth/send-otp",
      {
        method: "POST",
        json: { mobile },
        noSession: true,
      },
    );
    setLoading(false);
    if (!res.ok) {
      setError(res.error || res.message || "ارسال کد تأیید ناموفق بود.");
      return;
    }
    if (typeof res.data.digitCount === "number" && res.data.digitCount > 0) {
      setDigitCount(res.data.digitCount);
    }
    setStep("otp");
  };

  const handleVerifyOtp = async (code: string) => {
    if (code.length < 4) return;
    setLoading(true);
    setError(null);

    const verify = await gatewayFetch<{
      sessionToken?: string;
      user?: { name?: string; mobile?: string; walletBalanceToman?: number };
    }>("auth/verify-otp", {
      method: "POST",
      // Silent default only — name is not collected in UI. Gateway may still accept/ignore it.
      json: { mobile, code, name: "کاربر وام‌گرد" },
      noSession: true,
    });

    if (!verify.ok) {
      setLoading(false);
      setError(verify.error || verify.message || "کد تأیید واردشده اشتباه است.");
      setOtpKey((k) => k + 1);
      return;
    }

    const token = typeof verify.data.sessionToken === "string" ? verify.data.sessionToken : "";
    if (!token) {
      setLoading(false);
      setError("نشست کاربری ساخته نشد. دوباره تلاش کنید.");
      setOtpKey((k) => k + 1);
      return;
    }

    // Drop previous visitor's local session/history before writing the new account.
    clearSession();
    replaceServiceHistoryFromServer([]);
    replaceCreditHistoryFromServer([]);

    const nextUser: AppUser = {
      loggedIn: true,
      mobile: verify.data.user?.mobile || mobile,
      name: verify.data.user?.name || "کاربر وام‌گرد",
      sessionToken: token,
      // Start clean — NID/city/job come only from this mobile's vault / server profile.
    };
    saveSession(nextUser);
    hydrateSessionFromVault(nextUser);
    void syncAccountFromGateway().then(() => {
      void syncWalletFromGateway();
    });

    setLoading(false);
    setStep("success");

    setTimeout(() => {
      onClose();
      onSuccess?.(loadSession());
    }, 1200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
      onClick={required || step === "success" ? undefined : onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] rounded-t-[30px] border-t border-line/10 bg-card px-5 pb-8 pt-3 shadow-2xl animate-in slide-in-from-bottom-8 duration-200"
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line/20" />

        {step !== "success" && (
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {step === "otp" ? (
                <button
                  type="button"
                  onClick={() => {
                    setStep("phone");
                    setError(null);
                  }}
                  className="grid h-9 w-9 place-items-center rounded-full bg-tile text-ink active:scale-95 transition-transform"
                  aria-label="بازگشت"
                >
                  <ArrowRight size={18} />
                </button>
              ) : (
                <span className="grid h-9 w-9 place-items-center rounded-2xl bg-brand/10 text-brand">
                  <Smartphone size={18} />
                </span>
              )}
              <h3 className="text-base font-extrabold text-ink">{title}</h3>
            </div>

            {!required && (
              <button
                type="button"
                onClick={onClose}
                className="grid h-9 w-9 place-items-center rounded-full bg-tile text-ink active:scale-95 transition-transform"
                aria-label="بستن"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}

        {step === "phone" && (
          <div className="space-y-3">
            <p className="text-right text-xs leading-6 text-silver">{subtitle}</p>

            <MobileInput value={mobile} onChange={setMobile} showErrors={showErrors} />

            {error && (
              <div className="flex items-center justify-center gap-1.5 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-400">
                <ShieldAlert size={15} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <VamButton className="mt-2" loading={loading} onClick={handleSendOtp}>
              دریافت کد تأیید
            </VamButton>
          </div>
        )}

        {step === "otp" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-brand/15 bg-brand/5 p-3.5 text-center">
              <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold text-brand">
                <ShieldCheck size={16} />
                <span>
                  کد {fa(digitCount)} رقمی به شماره {fa(mobile)} ارسال شد
                </span>
              </div>
            </div>

            <OtpInput
              key={otpKey}
              length={digitCount}
              onComplete={handleVerifyOtp}
              loading={loading}
              error={error || undefined}
            />

            {error && (
              <div className="flex items-center justify-center gap-1.5 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-400 animate-in fade-in">
                <ShieldAlert size={15} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setStep("phone");
                setError(null);
              }}
              className="w-full py-1 text-center text-xs font-bold text-silver hover:text-brand"
            >
              ویرایش شماره موبایل
            </button>
          </div>
        )}

        {step === "success" && (
          <div className="flex flex-col items-center justify-center py-6 text-center animate-in zoom-in-95 duration-200">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-emerald-500/15 text-emerald-500">
              <CheckCircle2 size={38} />
            </span>
            <h3 className="mt-4 text-base font-black text-emerald-500">
              ورود با موفقیت انجام شد
            </h3>
            <p className="mt-1.5 text-xs font-bold text-silver">
              شماره {fa(mobile)} تأیید شد. در حال انتقال...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
