import { gatewayFetch } from "@/src/lib/gateway/client";

/** Fallback prices (Toman) when gateway CMS has no entry. Credit mirrors site when API available. */
const DEFAULT_PRICES: Record<string, number> = {
  "credit-assessment": 229_000,
  questionnaire: 49_000,
  "card-iban": 9_900,
  "card-to-iban": 9_900,
  "card-to-deposit": 9_900,
  "iban-inquiry": 9_900,
  "card-inquiry": 9_900,
  "cheque-color": 19_900,
  "back-cheques": 25_000,
  "back-cheques-legal": 25_000,
  "facility-inquiry": 35_000,
  "shahkar-verify": 15_000,
  "sayad-cheque-inquiry": 19_900,
  "sayad-serial": 19_900,
  "sayad-transfers-chain": 19_900,
  "sayad-accept-cheque": 19_900,
  "sayad-cancel-cheque": 19_900,
  "cleared-cheque": 19_900,
  "nid-inquiry": 15_000,
  "identification-inquiry": 20_000,
  "death-status": 15_000,
  "car-fines": 25_000,
  "negative-score": 25_000,
  "guaranty-inquiry": 25_000,
  "active-plates": 25_000,
  "plate-history": 25_000,
  "freeway-toll": 25_000,
  "third-party-insurance": 25_000,
  "postal-code": 12_000,
  "postal-code-coordinates": 12_000,
  "postal-inquiry": 12_000,
  "company-info": 25_000,
  "board-members": 25_000,
  "enamad-inquiry": 15_000,
  "iban-owner-verification": 15_000,
  "card-owner-verification": 15_000,
  "mobile-card-verification": 15_000,
  "national-card-image": 25_000,
  "national-card-ocr": 25_000,
  "live-video-kyc": 45_000,
  "video-national-card": 45_000,
  "license-check": 25_000,
  "sana-inquiry": 20_000,
  "deposit-to-iban": 9_900,
  "bill-inquiry": 9_900,
  "bill-detail": 9_900,
  "bill-history": 9_900,
  default: 19_900,
};

/**
 * Map app routes / catalog service ids → CMS price keys from vamgard.org gateway.
 */
const KEY_ALIASES: Record<string, string> = {
  "card-iban": "card-to-iban",
  "facility-card-to-iban-v2": "card-to-iban",
  "facility-card-to-iban-v5": "card-to-iban",
  "oak-iban-inquiry-get": "iban-inquiry",
  "billing-inquiry-cc-get": "bill-inquiry",
  "billing-detail-inquiry-cc-get": "bill-detail",
  "facility-nid-inquiry-cc-get": "nid-inquiry",
  "facility-nid-inquiry-sms-get": "nid-inquiry",
  "facility-shahkar-verify-get": "shahkar-verify",
  "credit-assessment-submit": "credit-assessment",
  "credit-v2-clients-client-id-assessment-submit-json-post-submit-post":
    "credit-assessment",
  "credit-v2-clients-client-id-cc-assessment-inquiry-get": "credit-assessment",
  "kyc-identification-inquiry-get": "identification-inquiry",
  "billing-driving-offense-get": "car-fines",
  "billing-negative-score-get": "negative-score",
  "credit-v2-clients-client-id-users-nid-sms-guaranty-inquiry-get-inquiry-get":
    "guaranty-inquiry",
  "credit-v2-clients-client-id-sayad-serial-inquiry-get-inquiry-get":
    "sayad-serial",
};

let cached: Record<string, number> | null = null;
let loadPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

function normalizeKey(serviceKey: string): string {
  const raw = (serviceKey || "").trim().toLowerCase();
  if (!raw) return "default";
  if (KEY_ALIASES[raw]) return KEY_ALIASES[raw];
  // strip catalog suffixes like -get / -post
  const stripped = raw.replace(/-(get|post|put|delete)$/i, "");
  if (KEY_ALIASES[stripped]) return KEY_ALIASES[stripped];
  return raw;
}

export function getServicePriceToman(serviceKey: string): number {
  const key = normalizeKey(serviceKey);
  if (cached && cached[key] != null) return cached[key];
  if (DEFAULT_PRICES[key] != null) return DEFAULT_PRICES[key];
  // fuzzy: if catalog id contains a known slug
  for (const [slug, price] of Object.entries(cached || DEFAULT_PRICES)) {
    if (slug !== "default" && key.includes(slug)) return price;
  }
  return (cached || DEFAULT_PRICES).default ?? DEFAULT_PRICES.default;
}

export function seedServicePrices(
  prices: { key?: string; Key?: string; priceToman?: number; PriceToman?: number }[],
) {
  const next: Record<string, number> = { ...DEFAULT_PRICES };
  for (const p of prices || []) {
    const key = normalizeKey(String(p.key ?? p.Key ?? ""));
    const amount = Number(p.priceToman ?? p.PriceToman ?? 0);
    if (key && key !== "default" && amount > 0) next[key] = amount;
  }
  // keep dual keys in sync
  if (next["card-to-iban"] && !next["card-iban"]) next["card-iban"] = next["card-to-iban"];
  if (next["card-iban"] && !next["card-to-iban"]) next["card-to-iban"] = next["card-iban"];
  cached = next;
  listeners.forEach((fn) => fn());
}

export function subscribeServicePrices(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Pull CMS/site-resolved prices from gateway (safe to call often; deduped). */
export async function ensureServicePricesLoaded(force = false): Promise<void> {
  if (!force && cached) return;
  if (!force && loadPromise) return loadPromise;
  loadPromise = (async () => {
    const res = await gatewayFetch<{
      ok?: boolean;
      prices?: { key?: string; priceToman?: number }[];
    }>("services/pricing", { noSession: true });
    if (res.ok && Array.isArray(res.data.prices)) {
      seedServicePrices(res.data.prices);
    } else if (!cached) {
      cached = { ...DEFAULT_PRICES };
      listeners.forEach((fn) => fn());
    }
  })().finally(() => {
    loadPromise = null;
  });
  return loadPromise;
}
