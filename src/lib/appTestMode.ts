/**
 * Local QA sandbox: wallet spend/charge stay on-device and must never hit live
 * ledger / payment analytics.
 *
 * Enable with NEXT_PUBLIC_APP_TEST_MODE=1 in .env.local
 */
export function isAppTestMode(): boolean {
  const v = (process.env.NEXT_PUBLIC_APP_TEST_MODE || "").trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "on";
}

export const APP_TEST_WALLET_BALANCE = 1_000_000;
