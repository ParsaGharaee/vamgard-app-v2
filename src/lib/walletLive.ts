import { isAppTestMode } from "@/src/lib/appTestMode";
import { gatewayFetch } from "@/src/lib/gateway/client";
import { humanizeGatewayError, isSessionError } from "@/src/lib/gatewayErrors";
import { loadSession } from "@/src/lib/session";
import {
  MIN_WALLET_CHARGE,
  TrendPoint,
  WalletState,
  WalletTx,
  chargeWallet,
  loadWallet,
  resetTestWallet,
  saveWallet,
  spendWallet,
} from "@/src/lib/walletStore";

type WalletBalanceRes = {
  ok?: boolean;
  balanceToman?: number;
  balance?: number;
  minChargeToman?: number;
};

type TxRes = {
  ok?: boolean;
  transactions?: Array<{
    id?: string;
    title?: string;
    amount?: number;
    amountToman?: number;
    kind?: "credit" | "debit";
    at?: string;
    type?: string;
    note?: string;
  }>;
};

type TrendRes = {
  ok?: boolean;
  changePercent?: number;
  points?: Array<{ day?: string; balance?: number; balanceToman?: number; atUtc?: string }>;
};

function mapTx(t: NonNullable<TxRes["transactions"]>[number]): WalletTx {
  const amount = Math.abs(Number(t.amountToman ?? t.amount ?? 0));
  const kind: "credit" | "debit" =
    t.kind === "credit" || t.kind === "debit"
      ? t.kind
      : Number(t.amountToman ?? t.amount ?? 0) >= 0
        ? "credit"
        : "debit";
  return {
    id: String(t.id || `tx-${Date.now()}`),
    title: t.title || t.note || t.type || "تراکنش",
    amount,
    at: t.at || "—",
    kind,
    icon: kind === "credit" ? "charge" : "service",
  };
}

/** Pull live wallet — in APP_TEST_MODE stays local (1M seed) and never writes live ledger. */
export async function syncWalletFromGateway(): Promise<{
  ok: boolean;
  state: WalletState;
  error?: string;
  sessionExpired?: boolean;
  minChargeToman: number;
}> {
  if (isAppTestMode()) {
    // Even in test mode: no seeded wallet for logged-out users.
    if (!loadSession().sessionToken) {
      return {
        ok: false,
        state: { balance: 0, monthlyChangePct: 0, txs: [], trend: [{ label: "امروز", balance: 0 }] },
        error: "برای مشاهده کیف پول وارد شوید.",
        sessionExpired: true,
        minChargeToman: MIN_WALLET_CHARGE,
      };
    }
    let state = loadWallet();
    if (!state.balance || state.balance < 1) {
      state = resetTestWallet();
    }
    return { ok: true, state, minChargeToman: MIN_WALLET_CHARGE };
  }

  const [bal, txs, trend] = await Promise.all([
    gatewayFetch<WalletBalanceRes>("me/wallet"),
    gatewayFetch<TxRes>("me/wallet/transactions?take=40"),
    gatewayFetch<TrendRes>("me/wallet/trend"),
  ]);

  if (!bal.ok) {
    return {
      ok: false,
      state: {
        balance: 0,
        monthlyChangePct: 0,
        txs: [],
        trend: [{ label: "امروز", balance: 0 }],
      },
      error: humanizeGatewayError(bal.error, bal.message),
      sessionExpired: isSessionError(bal.error),
      minChargeToman: MIN_WALLET_CHARGE,
    };
  }

  const balance = Number(bal.data.balanceToman ?? bal.data.balance ?? 0);
  const mappedTxs = (txs.data.transactions || []).map(mapTx);
  const points: TrendPoint[] = (trend.data.points || []).map((p, i, arr) => ({
    label: p.day || (i === arr.length - 1 ? "امروز" : String(i + 1)),
    balance: Number(p.balanceToman ?? p.balance ?? balance),
  }));

  const state: WalletState = {
    balance,
    monthlyChangePct: Number(trend.data.changePercent ?? 0),
    txs: mappedTxs.length
      ? mappedTxs
      : [
          {
            id: "empty",
            title: "هنوز تراکنشی ثبت نشده",
            amount: 0,
            at: "—",
            kind: "credit",
            icon: "reward",
          },
        ],
    trend: points.length ? points : [{ label: "امروز", balance }],
  };
  saveWallet(state);
  return {
    ok: true,
    state,
    minChargeToman: Number(bal.data.minChargeToman ?? MIN_WALLET_CHARGE),
  };
}

/** Start Zibal top-up; in test mode just credits local sandbox wallet. */
export async function startWalletCharge(
  amountToman: number,
  options?: { returnUrl?: string },
): Promise<{ ok: boolean; paymentUrl?: string; error?: string; sessionExpired?: boolean }> {
  if (isAppTestMode()) {
    const local = chargeWallet(amountToman, "شارژ تست");
    if (!local.ok) return { ok: false, error: local.error };
    return { ok: true, paymentUrl: undefined };
  }

  const res = await gatewayFetch<{ paymentUrl?: string }>("me/wallet/charge", {
    method: "POST",
    json: {
      amountToman,
      amount: amountToman,
      // After Zibal, redirect back into the app wallet instead of the website dashboard.
      returnUrl: options?.returnUrl,
      appReturnUrl: options?.returnUrl,
    },
  });
  if (!res.ok || !res.data.paymentUrl) {
    return {
      ok: false,
      error: humanizeGatewayError(res.error, res.message || "خطا در اتصال به درگاه."),
      sessionExpired: isSessionError(res.error),
    };
  }
  return { ok: true, paymentUrl: res.data.paymentUrl };
}

/** Spend — test mode = local only (excluded from live stats). */
export async function spendWalletLive(
  amountToman: number,
  title: string,
): Promise<{ ok: boolean; balanceToman?: number; error?: string; sessionExpired?: boolean }> {
  if (isAppTestMode()) {
    const local = spendWallet(amountToman, title);
    if (!local.ok) return { ok: false, error: local.error };
    return { ok: true, balanceToman: local.state.balance };
  }

  const res = await gatewayFetch<{ balanceToman?: number; balance?: number }>(
    "me/wallet/spend",
    {
      method: "POST",
      json: { amountToman, amount: amountToman, note: title, title },
    },
  );
  if (!res.ok) {
    return {
      ok: false,
      error: humanizeGatewayError(res.error, res.message || "پرداخت از کیف پول ناموفق بود."),
      sessionExpired: isSessionError(res.error),
    };
  }
  await syncWalletFromGateway();
  return {
    ok: true,
    balanceToman: Number(res.data.balanceToman ?? res.data.balance ?? 0),
  };
}
