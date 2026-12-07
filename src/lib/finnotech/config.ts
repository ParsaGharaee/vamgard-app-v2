import { GATEWAY_BASE } from "@/src/lib/gateway-server";

export type FinnotechConfig = {
  clientId: string;
  clientSecret: string;
  nid: string;
  /** Bank code registered on the Finnotech client (e.g. 062). */
  bank: string;
  baseUrl: string;
  redirectUri: string;
};

export function getFinnotechConfig(): FinnotechConfig {
  const clientId = process.env.FINNOTECH_CLIENT_ID || "";
  const clientSecret = process.env.FINNOTECH_CLIENT_SECRET || "";
  const nid = process.env.FINNOTECH_NID || "";
  const bank = process.env.FINNOTECH_BANK || "062";
  // Default: relay through vamgard.org App Gateway (whitelisted IP / registered domain).
  const baseUrl = (process.env.FINNOTECH_BASE_URL || `${GATEWAY_BASE}/finnotech`).replace(/\/$/, "");
  const redirectUri =
    process.env.FINNOTECH_REDIRECT_URI || "https://vamgard.org/api/credit/callback";

  return { clientId, clientSecret, nid, bank, baseUrl, redirectUri };
}

export function assertFinnotechConfig(cfg: FinnotechConfig) {
  if (!cfg.clientId || !cfg.clientSecret || !cfg.nid) {
    throw new Error(
      "پیکربندی فینوتک ناقص است. FINNOTECH_CLIENT_ID، FINNOTECH_CLIENT_SECRET و FINNOTECH_NID را در .env.local تنظیم کنید.",
    );
  }
}
