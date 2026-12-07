import { APP_TEST_WALLET_BALANCE, isAppTestMode } from "@/src/lib/appTestMode";

export const MIN_WALLET_CHARGE = 100_000;

export type WalletTx = {
  id: string;
  title: string;
  amount: number;
  at: string;
  kind: "credit" | "debit";
  icon?: "charge" | "service" | "reward";
  /** Local QA only — never mirrored to live stats. */
  isTest?: boolean;
};

export type TrendPoint = {
  label: string;
  balance: number;
};

export type WalletState = {
  balance: number;
  monthlyChangePct: number;
  txs: WalletTx[];
  trend: TrendPoint[];
};

/** Bump key when default balance / test sandbox changes so stale localStorage is dropped. */
const WALLET_KEY = isAppTestMode() ? "vamgard_wallet_test_v1" : "vamgard_wallet_mvp_v1";

const DEFAULT_WALLET: WalletState = {
  balance: isAppTestMode() ? APP_TEST_WALLET_BALANCE : 150_000,
  monthlyChangePct: 0,
  txs: isAppTestMode()
    ? [
        {
          id: "tx-test-seed",
          title: "شارژ تست (حساب نمی‌شود)",
          amount: APP_TEST_WALLET_BALANCE,
          at: "تست",
          kind: "credit",
          icon: "reward",
          isTest: true,
        },
      ]
    : [],
  trend: [{ label: "امروز", balance: isAppTestMode() ? APP_TEST_WALLET_BALANCE : 150_000 }],
};

function nowJalaliLabel() {
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
      .format(new Date())
      .replace("،", " ·");
  } catch {
    return "هم‌اکنون";
  }
}

export function loadWallet(): WalletState {
  if (typeof window === "undefined") return DEFAULT_WALLET;
  try {
    const raw = localStorage.getItem(WALLET_KEY);
    if (!raw) {
      localStorage.setItem(WALLET_KEY, JSON.stringify(DEFAULT_WALLET));
      return DEFAULT_WALLET;
    }
    return { ...DEFAULT_WALLET, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_WALLET;
  }
}

export function saveWallet(state: WalletState) {
  if (typeof window === "undefined") return;
  localStorage.setItem(WALLET_KEY, JSON.stringify(state));
  window.dispatchEvent(new Event("vamgard-wallet"));
}

export function resetTestWallet(balance = APP_TEST_WALLET_BALANCE): WalletState {
  const state: WalletState = {
    balance,
    monthlyChangePct: 0,
    txs: [
      {
        id: `tx-test-seed-${Date.now()}`,
        title: "شارژ تست (حساب نمی‌شود)",
        amount: balance,
        at: nowJalaliLabel(),
        kind: "credit",
        icon: "reward",
        isTest: true,
      },
    ],
    trend: [{ label: "امروز", balance }],
  };
  saveWallet(state);
  return state;
}

export function chargeWallet(
  amount: number,
  title = "شارژ کیف پول",
): { ok: boolean; error?: string; state: WalletState } {
  const current = loadWallet();
  if (amount < MIN_WALLET_CHARGE) {
    return {
      ok: false,
      error: `حداقل مبلغ شارژ ${MIN_WALLET_CHARGE.toLocaleString("en-US")} تومان است.`,
      state: current,
    };
  }
  const nextBalance = current.balance + amount;
  const tx: WalletTx = {
    id: `tx-${Date.now()}`,
    title: isAppTestMode() ? `[تست] ${title}` : title,
    amount,
    at: nowJalaliLabel(),
    kind: "credit",
    icon: "charge",
    isTest: isAppTestMode() || undefined,
  };
  const nextState: WalletState = {
    ...current,
    balance: nextBalance,
    txs: [tx, ...current.txs],
    trend: [...current.trend.slice(-4), { label: "امروز", balance: nextBalance }],
  };
  saveWallet(nextState);
  return { ok: true, state: nextState };
}

export function spendWallet(
  amount: number,
  title: string,
): { ok: boolean; error?: string; state: WalletState } {
  const current = loadWallet();
  if (current.balance < amount) {
    return { ok: false, error: "موجودی کیف پول کافی نیست.", state: current };
  }
  const nextBalance = current.balance - amount;
  const tx: WalletTx = {
    id: `tx-${Date.now()}`,
    title: isAppTestMode() ? `[تست] ${title}` : title,
    amount,
    at: nowJalaliLabel(),
    kind: "debit",
    icon: "service",
    isTest: isAppTestMode() || undefined,
  };
  const nextState: WalletState = {
    ...current,
    balance: nextBalance,
    txs: [tx, ...current.txs],
    trend: [...current.trend.slice(-4), { label: "امروز", balance: nextBalance }],
  };
  saveWallet(nextState);
  return { ok: true, state: nextState };
}

export function useWalletListener(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  const h = () => cb();
  window.addEventListener("vamgard-wallet", h);
  window.addEventListener("storage", h);
  return () => {
    window.removeEventListener("vamgard-wallet", h);
    window.removeEventListener("storage", h);
  };
}
