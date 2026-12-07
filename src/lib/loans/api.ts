import { BANKS, type BankKey } from "@/src/lib/constants/banks";
import type { Loan } from "@/src/components/loans/data";

export const SITE_ORIGIN = (
  process.env.NEXT_PUBLIC_VAMGARD_API || "https://vamgard.org"
).replace(/\/$/, "");

const LOANS_API = `${SITE_ORIGIN}/api/v1/loans`;

const BANK_SLUG_MAP: Record<string, BankKey> = {
  melli: "melli",
  "bank-melli": "melli",
  melliiran: "melli",
  maskan: "maskan",
  "bank-maskan": "maskan",
  mellat: "mellat",
  "bank-mellat": "mellat",
  saman: "saman",
  "bank-saman": "saman",
  saderat: "saderat",
  "bank-saderat": "saderat",
  pasargad: "pasargad",
  "bank-pasargad": "pasargad",
  tejarat: "tejarat",
  "bank-tejarat": "tejarat",
  parsian: "parsian",
  "bank-parsian": "parsian",
  mehr: "mehr",
  mehiran: "mehr",
  "bank-mehr": "mehr",
  "mehr-iran": "mehr",
  post: "post",
  postbank: "post",
  "post-bank": "post",
  "bank-post": "post",
  eghtesadnovin: "eghtesadNovin",
  "eghtesad-novin": "eghtesadNovin",
  "bank-eghtesad-novin": "eghtesadNovin",
  iranzamin: "iranZamin",
  "iran-zamin": "iranZamin",
  "bank-iran-zamin": "iranZamin",
  ayande: "ayande",
  "bank-ayande": "ayande",
  day: "day",
  "bank-day": "day",
  gardeshgari: "gardeshgari",
  "bank-gardeshgari": "gardeshgari",
  karafarin: "karafarin",
  "bank-karafarin": "karafarin",
  keshavarzi: "keshavarzi",
  "bank-keshavarzi": "keshavarzi",
  khavarmianeh: "khavarmianeh",
  "bank-khavarmianeh": "khavarmianeh",
  markazi: "markazi",
  "bank-markazi": "markazi",
  melal: "melal",
  "bank-melal": "melal",
  refah: "refah",
  "bank-refah": "refah",
  resalat: "resalat",
  "bank-resalat": "resalat",
  sanatmadan: "sanatMadan",
  "sanat-madan": "sanatMadan",
  "bank-sanat-va-madan": "sanatMadan",
  sarmayeh: "sarmayeh",
  "bank-sarmayeh": "sarmayeh",
  sepah: "sepah",
  "bank-sepah": "sepah",
  shahr: "shahr",
  "bank-shahr": "shahr",
  sina: "sina",
  "bank-sina": "sina",
  toseetaavon: "toseeTaavon",
  "tosee-taavon": "toseeTaavon",
  "bank-tosee-taavon": "toseeTaavon",
};

function pick<T = unknown>(...vals: unknown[]): T | undefined {
  for (const v of vals) {
    if (v !== undefined && v !== null && v !== "") return v as T;
  }
  return undefined;
}

export function absoluteSiteUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  const p = String(path).trim();
  if (!p) return undefined;
  if (/^https?:\/\//i.test(p)) return p;
  return `${SITE_ORIGIN}${p.startsWith("/") ? p : `/${p}`}`;
}

export function toBankKey(slug?: string | null, name?: string | null): BankKey {
  const raw = String(slug || "").trim();
  if (raw && raw in BANKS) return raw as BankKey;
  const normalized = raw.toLowerCase().replace(/[\s_]+/g, "-");
  if (normalized in BANK_SLUG_MAP) return BANK_SLUG_MAP[normalized];
  const compact = normalized.replace(/-/g, "");
  if (compact in BANK_SLUG_MAP) return BANK_SLUG_MAP[compact];

  const bankName = String(name || "");
  if (bankName.includes("ملی")) return "melli";
  if (bankName.includes("ملت")) return "mellat";
  if (bankName.includes("مسکن")) return "maskan";
  if (bankName.includes("سامان")) return "saman";
  if (bankName.includes("صادرات")) return "saderat";
  if (bankName.includes("پاسارگاد")) return "pasargad";
  if (bankName.includes("تجارت")) return "tejarat";
  if (bankName.includes("اقتصاد")) return "eghtesadNovin";
  if (bankName.includes("مهر")) return "mehr";
  if (bankName.includes("پست")) return "post";
  if (bankName.includes("پارسیان")) return "parsian";
  if (bankName.includes("رفاه")) return "refah";
  if (bankName.includes("رسالت")) return "resalat";
  if (bankName.includes("سپه")) return "sepah";
  if (bankName.includes("شهر")) return "shahr";
  if (bankName.includes("سینا")) return "sina";
  if (bankName.includes("آینده")) return "ayande";
  if (bankName.includes("کشاورزی")) return "keshavarzi";
  return "melli";
}

export function toLoanCategory(v?: string | null): string {
  const s = String(v || "");
  if (s.includes("مسکن") || s.includes("جعاله") || s.includes("ودیعه")) return "مسکن";
  if (s.includes("خودرو") || s.includes("اتومبیل")) return "خودرو";
  if (s.includes("کالا") || s.includes("لوازم")) return "کالا";
  if (s.includes("ازدواج") || s.includes("فرزند")) return "شخصی";
  if (s.includes("فوری") || s.includes("ضروری") || s.includes("نقدی")) return "شخصی";
  return s.trim() || "شخصی";
}

export type SiteLoan = Loan & {
  bankName?: string;
  logoUrl?: string;
  featured?: boolean;
  shortDescription?: string;
  externalUrl?: string;
};

export function mapSiteLoan(raw: any): SiteLoan | null {
  const slug = String(pick(raw?.slug, raw?.Slug, raw?.id, raw?.Id) || "").trim();
  const title = String(pick(raw?.title, raw?.Title) || "").trim();
  if (!slug || !title) return null;

  const bankObj = pick<any>(raw?.bank, raw?.Bank) || {};
  const typeObj = pick<any>(raw?.loanType, raw?.LoanType) || {};
  const maxAmount = Number(pick(raw?.maxAmount, raw?.MaxAmount, raw?.amount) || 0);
  const rate = Number(pick(raw?.interestRate, raw?.InterestRate) || 0);
  const months = Math.max(1, Number(pick(raw?.repaymentMonths, raw?.RepaymentMonths) || 12) || 12);
  const monthly =
    maxAmount > 0
      ? Math.max(1, Math.round((maxAmount * (1 + rate / 100)) / months))
      : 0;
  const bankName = String(pick(bankObj?.name, bankObj?.Name) || "");
  const bankSlug = String(pick(bankObj?.slug, bankObj?.Slug) || "");
  const logoUrl = absoluteSiteUrl(
    pick<string>(bankObj?.logoUrl, bankObj?.LogoUrl, raw?.logoUrl),
  );

  return {
    id: slug,
    t: title,
    bank: toBankKey(bankSlug, bankName),
    bankName: bankName || undefined,
    logoUrl,
    cat: toLoanCategory(pick<string>(typeObj?.name, typeObj?.Name, raw?.cat)),
    a: Math.max(0, Math.round(maxAmount / 1_000_000)),
    r: Math.max(0, rate),
    n: months,
    q: monthly > 0 ? monthly.toLocaleString("en-US") : "—",
    ok: Number(pick(raw?.ok, raw?.matchScore) || (raw?.isFeatured || raw?.IsFeatured ? 85 : 70)),
    featured: Boolean(pick(raw?.isFeatured, raw?.IsFeatured)),
    shortDescription: String(
      pick(raw?.shortDescription, raw?.ShortDescription) || "",
    ).trim() || undefined,
    externalUrl: String(pick(raw?.externalUrl, raw?.ExternalUrl) || "").trim() || undefined,
  };
}

export async function fetchAllSiteLoans(options?: {
  featuredOnly?: boolean;
  signal?: AbortSignal;
}): Promise<SiteLoan[]> {
  const all: SiteLoan[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages && page <= 20) {
    const url = new URL(LOANS_API);
    url.searchParams.set("page", String(page));
    url.searchParams.set("pageSize", "100");
    if (options?.featuredOnly) url.searchParams.set("featured", "true");

    const res = await fetch(url.toString(), {
      cache: "no-store",
      signal: options?.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`loans_http_${res.status}`);
    const json = await res.json();
    const items = Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.loans)
          ? json.loans
          : [];
    for (const item of items) {
      const mapped = mapSiteLoan(item);
      if (mapped) all.push(mapped);
    }
    totalPages = Math.max(1, Number(json?.pagination?.totalPages || 1));
    if (items.length === 0) break;
    page += 1;
  }

  return all;
}

export async function fetchFeaturedSiteLoans(limit = 8, signal?: AbortSignal): Promise<SiteLoan[]> {
  try {
    const featured = await fetchAllSiteLoans({ featuredOnly: true, signal });
    if (featured.length > 0) return featured.slice(0, limit);
  } catch {
    /* fall through */
  }
  const all = await fetchAllSiteLoans({ signal });
  return all.slice(0, limit);
}

export async function fetchSiteLoanDetail(slugOrId: string, signal?: AbortSignal): Promise<any | null> {
  const res = await fetch(`${LOANS_API}/${encodeURIComponent(slugOrId)}`, {
    cache: "no-store",
    signal,
    headers: { Accept: "application/json" },
  });
  if (!res.ok) return null;
  return res.json();
}
