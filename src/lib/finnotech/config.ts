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

/** Team defaults already used in committed .env.production / .env.development. */
const DEFAULTS = {
  clientId: "1vamgard",
  clientSecret: "CIQmpRbpG1cwKlh7pdMY",
  /** Finnotech registered client NID for 1vamgard — not an end-user national code. */
  nid: "0019849583",
  bank: "062",
  redirectUri: "https://vamgard.org/api/credit/callback",
} as const;

export function getFinnotechConfig(): FinnotechConfig {
  const clientId = process.env.FINNOTECH_CLIENT_ID || DEFAULTS.clientId;
  const clientSecret = process.env.FINNOTECH_CLIENT_SECRET || DEFAULTS.clientSecret;
  const nid = process.env.FINNOTECH_NID || DEFAULTS.nid;
  const bank = process.env.FINNOTECH_BANK || DEFAULTS.bank;
  // Default: relay through vamgard.org App Gateway (whitelisted IP / registered domain).
  const baseUrl = (
    process.env.FINNOTECH_BASE_URL || `${GATEWAY_BASE}/finnotech`
  ).replace(/\/$/, "");
  const redirectUri = process.env.FINNOTECH_REDIRECT_URI || DEFAULTS.redirectUri;

  return { clientId, clientSecret, nid, bank, baseUrl, redirectUri };
}

export function assertFinnotechConfig(cfg: FinnotechConfig) {
  if (!cfg.clientId || !cfg.clientSecret || !cfg.nid) {
    throw new Error(
      "پیکربندی فینوتک ناقص است. FINNOTECH_CLIENT_ID، FINNOTECH_CLIENT_SECRET و FINNOTECH_NID را در .env.development یا .env.local تنظیم کنید.",
    );
  }
}
