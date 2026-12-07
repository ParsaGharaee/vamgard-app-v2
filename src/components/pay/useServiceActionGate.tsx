"use client";

import { useRef, useState } from "react";
import { LoginSheet } from "@/src/components/auth/LoginSheet";
import { PayOrWalletModal } from "./PayOrWalletModal";
import { loadSession } from "@/src/lib/session";
import { getServicePriceToman } from "@/src/lib/servicePricing";
import { addServiceHistory } from "@/src/lib/historyStore";

type GateOptions = {
  serviceKey?: string;
  historyHref?: string;
};

/**
 * Login → pay bottom-sheet → run action.
 * Always shows PayOrWallet sheet (no silent wallet spend) so the user confirms payment.
 */
export function useServiceActionGate(
  priceToman: number,
  serviceTitle: string,
  options: GateOptions = {},
) {
  const amount = priceToman > 0 ? priceToman : getServicePriceToman(options.serviceKey || "default");
  const [loginOpen, setLoginOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const pendingAction = useRef<(() => void) | null>(null);

  const openPaySheet = () => setPayOpen(true);

  const runWithGate = (action: () => void) => {
    pendingAction.current = action;
    if (!loadSession().loggedIn || !loadSession().sessionToken) {
      setLoginOpen(true);
      return;
    }
    openPaySheet();
  };

  const GateSheets = (
    <>
      <LoginSheet
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        title={`ورود برای ${serviceTitle}`}
        subtitle="برای پرداخت و ثبت نتیجه در حساب، ابتدا شماره موبایل را تأیید کنید."
        onSuccess={() => {
          setLoginOpen(false);
          openPaySheet();
        }}
      />
      <PayOrWalletModal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        amountToman={amount}
        serviceTitle={serviceTitle}
        onPaid={() => {
          setPayOpen(false);
          addServiceHistory({
            serviceId: options.serviceKey || "service",
            title: serviceTitle,
            href: options.historyHref || "/",
            amountToman: amount,
            summary: "پرداخت انجام شد — در حال استعلام",
            rows: [
              { label: "سرویس", value: serviceTitle },
              { label: "مبلغ", value: `${amount.toLocaleString("en-US")} تومان` },
            ],
          });
          pendingAction.current?.();
          pendingAction.current = null;
        }}
      />
    </>
  );

  return { runWithGate, GateSheets, priceToman: amount };
}
