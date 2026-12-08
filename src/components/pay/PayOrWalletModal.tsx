"use client";

import { useEffect, useState } from "react";
import { CreditCard, Wallet, X } from "lucide-react";
import { VamButton } from "@/src/components/services/shared";
import { fa, toEnDigits } from "@/src/lib/format";
import { MIN_WALLET_CHARGE, loadWallet, useWalletListener } from "@/src/lib/walletStore";
import { spendWalletLive, startWalletCharge, syncWalletFromGateway } from "@/src/lib/walletLive";
import { isAppTestMode } from "@/src/lib/appTestMode";
import { loadSession } from "@/src/lib/session";
import { LoginSheet } from "@/src/components/auth/LoginSheet";

export async function tryDirectWalletSpend(amountToman: number, serviceTitle: string): Promise<boolean> {
  if (!isAppTestMode() && !loadSession().sessionToken) return false;
  const synced = await syncWalletFromGateway();
  if (!synced.ok || synced.sessionExpired || synced.state.balance < amountToman) return false;
  const res = await spendWalletLive(amountToman, serviceTitle);
  return res.ok;
}

type Props = {
  open: boolean;
  onClose: () => void;
  amountToman: number;
  serviceTitle: string;
  onPaid: () => void;
};

export function PayOrWalletModal({ open, onClose, amountToman, serviceTitle, onPaid }: Props) {
  const [balance, setBalance] = useState(0);
  const [balanceLive, setBalanceLive] = useState(false);
  const [mode, setMode] = useState<"direct" | "charge">("direct");
  const [chargeAmount, setChargeAmount] = useState(String(Math.max(MIN_WALLET_CHARGE, amountToman)));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const testMode = isAppTestMode();

  useEffect(() => {
    if (!open) return;
    setError(null);
    setBalanceLive(false);
    void syncWalletFromGateway().then((r) => {
      if (r.ok) {
        setBalance(r.state.balance);
        setBalanceLive(true);
        return;
      }
      setBalance(0);
      setBalanceLive(false);
      if (!testMode && (r.sessionExpired || !loadSession().sessionToken)) {
        setError(r.error || "نشست شما منقضی شده؛ دوباره وارد شوید.");
        setLoginOpen(true);
      }
    });
    return useWalletListener(() => setBalance(loadWallet().balance));
  }, [open, testMode]);

  if (!open) return null;

  const chargeNum = Number(chargeAmount) || 0;
  const chargeValid = chargeNum >= MIN_WALLET_CHARGE;
  const canSpendWallet = balanceLive && balance >= amountToman;

  const requireSession = () => {
    if (testMode) return true;
    if (loadSession().sessionToken) return true;
    setLoginOpen(true);
    setError("برای پرداخت ابتدا با پیامک وارد شوید.");
    return false;
  };

  const handleConfirm = async () => {
    setError(null);
    if (!requireSession()) return;
    setLoading(true);

    if (mode === "direct") {
      if (testMode) {
        const spent = await spendWalletLive(amountToman, serviceTitle);
        setLoading(false);
        if (!spent.ok) {
          setError(spent.error || "پرداخت تست ناموفق بود.");
          return;
        }
        setBalance(loadWallet().balance);
        setBalanceLive(true);
        onClose();
        onPaid();
        return;
      }
      const returnUrl =
        typeof window !== "undefined" ? `${window.location.origin}/wallet` : undefined;
      const charge = await startWalletCharge(Math.max(amountToman, MIN_WALLET_CHARGE), {
        returnUrl,
      });
      setLoading(false);
      if (!charge.ok) {
        setError(charge.error || "خطا در اتصال به درگاه.");
        if (charge.sessionExpired) setLoginOpen(true);
        return;
      }
      if (!charge.paymentUrl) {
        setBalance(loadWallet().balance);
        setBalanceLive(true);
        onClose();
        onPaid();
        return;
      }
      window.location.href = charge.paymentUrl;
      return;
    }

    if (!chargeValid) {
      setLoading(false);
      setError(`حداقل مبلغ شارژ کیف پول ${fa(MIN_WALLET_CHARGE.toLocaleString("en-US"))} تومان است.`);
      return;
    }

    const returnUrl =
      typeof window !== "undefined" ? `${window.location.origin}/wallet` : undefined;
    const charge = await startWalletCharge(chargeNum, { returnUrl });
    setLoading(false);
    if (testMode || !charge.paymentUrl) {
      if (!charge.ok) {
        setError(charge.error || "شارژ تست ناموفق بود.");
        return;
      }
      setBalance(loadWallet().balance);
      setBalanceLive(true);
      return;
    }
    if (!charge.ok || !charge.paymentUrl) {
      setError(charge.error || "خطا در شارژ کیف پول.");
      if (charge.sessionExpired) setLoginOpen(true);
      return;
    }
    window.location.href = charge.paymentUrl;
  };

  const handleSpendFromWallet = async () => {
    setError(null);
    if (!requireSession()) return;
    setLoading(true);
    const spent = await spendWalletLive(amountToman, serviceTitle);
    setLoading(false);
    if (!spent.ok) {
      setError(spent.error || "موجودی کافی نیست.");
      if (spent.sessionExpired) setLoginOpen(true);
      return;
    }
    setBalance(loadWallet().balance);
    onClose();
    onPaid();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] rounded-t-[30px] border-t border-line/10 bg-card px-5 pb-8 pt-3 shadow-2xl animate-in slide-in-from-bottom-8 duration-200"
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line/20" />

        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-extrabold">پرداخت هزینه سرویس</h3>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full bg-tile"
          >
            <X size={18} />
          </button>
        </div>

        {testMode && (
          <p className="mb-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-center text-[11px] font-bold text-amber-600">
            حالت تست — موجودی و تراکنش‌ها فقط لوکال‌اند و در آمار سایت حساب نمی‌شوند.
          </p>
        )}

        <div className="rounded-2xl bg-tile/40 p-3 text-right">
          <div className="text-xs text-silver">{serviceTitle}</div>
          <div className="mt-1 flex items-center justify-between">
            <span className="text-[11px] text-amber-500">
              {balanceLive
                ? `موجودی فعلی: ${fa(balance.toLocaleString("en-US"))} تومان`
                : "موجودی پس از ورود نمایش داده می‌شود"}
            </span>
            <span className="text-lg font-black text-brand">
              {fa(amountToman.toLocaleString("en-US"))} تومان
            </span>
          </div>
        </div>

        {canSpendWallet && (
          <VamButton className="mt-3" loading={loading} onClick={handleSpendFromWallet}>
            پرداخت از کیف پول
          </VamButton>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setMode("direct")}
            className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-xs font-extrabold transition-all ${
              mode === "direct" ? "border-brand bg-brand/10 text-brand" : "border-line/10 surface text-ink"
            }`}
          >
            <CreditCard size={22} />
            <span>{testMode ? "پرداخت تست" : "پرداخت مستقیم"}</span>
          </button>

          <button
            type="button"
            onClick={() => setMode("charge")}
            className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-xs font-extrabold transition-all ${
              mode === "charge" ? "border-brand bg-brand/10 text-brand" : "border-line/10 surface text-ink"
            }`}
          >
            <Wallet size={22} />
            <span>شارژ کیف پول</span>
          </button>
        </div>

        {mode === "charge" && (
          <div className="mt-4 space-y-2">
            <div className="grid grid-cols-3 gap-1.5">
              {[100_000, 200_000, 500_000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setChargeAmount(String(amt))}
                  className={`rounded-xl border py-2 text-[11px] font-bold ${
                    chargeNum === amt ? "border-brand bg-brand/10 text-brand" : "border-line/10 surface"
                  }`}
                >
                  {fa(amt.toLocaleString("en-US"))}
                </button>
              ))}
            </div>

            <input
              dir="ltr"
              value={chargeAmount ? fa(chargeAmount) : ""}
              onChange={(e) => setChargeAmount(toEnDigits(e.target.value).replace(/\D/g, ""))}
              inputMode="numeric"
              className="surface w-full rounded-xl border border-line/15 px-3 py-2.5 text-left text-sm font-bold outline-none focus:border-brand"
              placeholder={fa(String(MIN_WALLET_CHARGE))}
            />
            <p className="text-[10px] text-silver">
              حداقل مبلغ شارژ {fa(MIN_WALLET_CHARGE.toLocaleString("en-US"))} تومان است.
            </p>
          </div>
        )}

        {error && <p className="mt-3 text-center text-[11px] font-bold text-red-400">{error}</p>}

        <VamButton
          className="mt-4"
          onClick={handleConfirm}
          loading={loading}
          disabled={mode === "charge" && !chargeValid}
        >
          {mode === "direct"
            ? `${testMode ? "پرداخت تست" : "پرداخت مستقیم"} ${fa(amountToman.toLocaleString("en-US"))} تومان`
            : testMode
              ? "شارژ تست کیف پول"
              : "رفتن به درگاه شارژ کیف پول"}
        </VamButton>

        <LoginSheet
          open={loginOpen}
          onClose={() => setLoginOpen(false)}
          title="ورود مجدد"
          subtitle="نشست قبلی منقضی شده؛ با پیامک دوباره وارد شوید تا پرداخت انجام شود."
          onSuccess={() => {
            setLoginOpen(false);
            setError(null);
            void syncWalletFromGateway().then((r) => {
              if (r.ok) {
                setBalance(r.state.balance);
                setBalanceLive(true);
              }
            });
          }}
        />
      </div>
    </div>
  );
}
