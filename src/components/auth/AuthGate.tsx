"use client";

import { useEffect, useState } from "react";
import { LoginSheet } from "./LoginSheet";
import { loadSession, useSessionListener } from "@/src/lib/session";
import { syncAccountFromGateway } from "@/src/lib/accountSync";

function isLocalDevHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1" || host === "::1") return true;
  // LAN / private network
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  // local share tunnels
  if (
    host.endsWith(".loca.lt") ||
    host.endsWith(".localtunnel.me") ||
    host.endsWith(".trycloudflare.com") ||
    host.endsWith(".ngrok-free.app") ||
    host.endsWith(".ngrok.io")
  ) {
    return true;
  }
  return process.env.NEXT_PUBLIC_DEFER_LOGIN === "1";
}

/**
 * On production hosts: blocks the app until the user verifies mobile OTP.
 * On local/dev/tunnel: lets browsing freely; login happens only when an action needs it.
 * After login, syncs profile / credit / bank-panel history / wallet.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [deferLogin, setDeferLogin] = useState(false);

  useEffect(() => {
    const sync = () => {
      const s = loadSession();
      setLoggedIn(Boolean(s.loggedIn && s.sessionToken));
      setReady(true);
    };
    if (typeof window !== "undefined") {
      setDeferLogin(isLocalDevHost(window.location.hostname));
    }
    sync();
    return useSessionListener(sync);
  }, []);

  useEffect(() => {
    if (!loggedIn) return;
    let cancelled = false;
    setSyncing(true);
    void syncAccountFromGateway().finally(() => {
      if (!cancelled) setSyncing(false);
    });
    return () => {
      cancelled = true;
    };
  }, [loggedIn]);

  if (!ready) {
    return <div className="app-bg fixed inset-0 mx-auto max-w-[430px]" />;
  }

  return (
    <>
      {children}
      {syncing && loggedIn && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-[60] mx-auto max-w-[430px] px-4">
          <div className="rounded-xl bg-brand/90 px-3 py-2 text-center text-[11px] font-bold text-white shadow-lg">
            در حال بارگذاری اطلاعات حساب و سوابق بانکی…
          </div>
        </div>
      )}
      {!deferLogin && (
        <LoginSheet
          open={!loggedIn}
          required
          onClose={() => {}}
          title="ورود به وام‌گرد"
          subtitle="برای مشاهده سوابق اعتبارسنجی و استفاده از خدمات، شماره موبایل خود را تأیید کنید."
          onSuccess={() => {
            setLoggedIn(true);
            void syncAccountFromGateway();
          }}
        />
      )}
    </>
  );
}
