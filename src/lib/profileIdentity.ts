import { gatewayFetch } from "@/src/lib/gateway/client";
import { loadSession, saveSession, type AppUser } from "@/src/lib/session";

const VAULT_KEY = "vamgard_person_profiles_v1";

/** Finnotech *client* company NID — must never become a person's profile national code. */
export const FINNOTECH_CLIENT_NID = "0019849583";

export type PersonProfile = {
  nationalCode?: string;
  name?: string;
  city?: string;
  job?: string;
  updatedAt?: string;
};

type VaultMap = Record<string, PersonProfile>;

/** Last 10 digits — shared key for 09xxxxxxxxx / 9xxxxxxxxx. */
export function mobileKey(mobile?: string | null): string | null {
  const digits = String(mobile || "").replace(/\D/g, "");
  if (digits.length < 10) return null;
  return digits.slice(-10);
}

export function normalizeNationalCode(raw?: string | null): string | null {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!/^\d{10}$/.test(digits)) return null;
  // Never treat the Finnotech client NID as a user identity.
  if (digits === FINNOTECH_CLIENT_NID) return null;
  return digits;
}

export function scrubClientNidFromSession() {
  const session = loadSession();
  if (!session.nationalCode) return;
  if (String(session.nationalCode).replace(/\D/g, "") !== FINNOTECH_CLIENT_NID) return;
  saveSession({ ...session, nationalCode: undefined });
  if (session.mobile) {
    patchPersonProfile(session.mobile, { nationalCode: undefined });
  }
}

function readVault(): VaultMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(VAULT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as VaultMap;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeVault(map: VaultMap) {
  if (typeof window === "undefined") return;
  localStorage.setItem(VAULT_KEY, JSON.stringify(map));
}

export function loadPersonProfile(mobile?: string | null): PersonProfile {
  const key = mobileKey(mobile);
  if (!key) return {};
  return { ...readVault()[key] };
}

export function patchPersonProfile(mobile: string | null | undefined, patch: PersonProfile) {
  const key = mobileKey(mobile);
  if (!key) return;
  const map = readVault();
  const next: PersonProfile = {
    ...map[key],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  // Explicit clear — undefined must remove the field, not leave a stale vault value.
  if ("nationalCode" in patch && !patch.nationalCode) delete next.nationalCode;
  if (next.nationalCode === FINNOTECH_CLIENT_NID) delete next.nationalCode;
  map[key] = next;
  writeVault(map);
}

function sameMobile(a?: string | null, b?: string | null): boolean {
  const ka = mobileKey(a);
  const kb = mobileKey(b);
  return Boolean(ka && kb && ka === kb);
}

/**
 * Bind a national code to the logged-in account holder only.
 * If `contextMobile` is set and differs from the session mobile, skip (inquiry about someone else).
 */
export async function rememberPersonNationalCode(
  nationalCode: string,
  options?: {
    /** Mobile used in the service form — must match account mobile when provided. */
    contextMobile?: string;
    /** Also persist name/city/job alongside. */
    extras?: Omit<PersonProfile, "nationalCode" | "updatedAt">;
    /** Profile page / explicit self-save — ignore mobile mismatch. */
    force?: boolean;
  },
): Promise<{ ok: boolean; reason?: string }> {
  const nid = normalizeNationalCode(nationalCode);
  if (!nid) {
    return {
      ok: false,
      reason:
        String(nationalCode || "").replace(/\D/g, "") === FINNOTECH_CLIENT_NID
          ? "client_nid"
          : "invalid_nid",
    };
  }

  const session = loadSession();
  const accountMobile = mobileKey(session.mobile);
  const contextMobile = mobileKey(options?.contextMobile);

  if (!options?.force && contextMobile && accountMobile && contextMobile !== accountMobile) {
    return { ok: false, reason: "other_person" };
  }

  const ownerMobile = accountMobile || contextMobile;
  if (!ownerMobile) return { ok: false, reason: "no_mobile" };

  patchPersonProfile(ownerMobile, {
    nationalCode: nid,
    ...(options?.extras || {}),
  });

  // Only mutate the active session when it belongs to this owner.
  if (session.loggedIn && sameMobile(session.mobile, ownerMobile)) {
    saveSession({
      ...loadSession(),
      nationalCode: nid,
      ...(options?.extras?.name ? { name: options.extras.name } : {}),
      ...(options?.extras?.city ? { city: options.extras.city } : {}),
      ...(options?.extras?.job ? { job: options.extras.job } : {}),
    });
  }

  if (session.loggedIn && session.sessionToken && sameMobile(session.mobile, ownerMobile)) {
    const res = await gatewayFetch("me/profile", {
      method: "PUT",
      json: {
        nationalCode: nid,
        ...(options?.extras?.name ? { name: options.extras.name, fullName: options.extras.name } : {}),
        ...(options?.extras?.city ? { city: options.extras.city } : {}),
        ...(options?.extras?.job ? { job: options.extras.job } : {}),
      },
    });
    if (!res.ok) return { ok: false, reason: "gateway" };
  }

  return { ok: true };
}

/** After OTP login: restore this mobile's vault into the fresh session (no other user's PII). */
export function hydrateSessionFromVault(session?: AppUser): AppUser {
  const current = session || loadSession();
  if (!current.loggedIn) return current;
  const vault = loadPersonProfile(current.mobile);
  const next: AppUser = {
    ...current,
    nationalCode: current.nationalCode || vault.nationalCode,
    city: current.city || vault.city,
    job: current.job || vault.job,
    name:
      current.name && current.name !== "کاربر وام‌گرد"
        ? current.name
        : vault.name || current.name,
  };
  saveSession(next);
  return next;
}

/** Full personal-profile save for the logged-in user. */
export async function savePersonalProfile(fields: {
  name?: string;
  city?: string;
  job?: string;
  nationalCode?: string;
}): Promise<{ ok: boolean; message?: string }> {
  const session = loadSession();
  if (!session.loggedIn || !session.sessionToken) {
    return { ok: false, message: "ابتدا وارد حساب شوید." };
  }

  const nid = fields.nationalCode ? normalizeNationalCode(fields.nationalCode) : null;
  if (fields.nationalCode && !nid) {
    return { ok: false, message: "کد ملی نامعتبر است." };
  }

  const next: AppUser = {
    ...session,
    name: fields.name?.trim() || session.name,
    city: fields.city?.trim() || undefined,
    job: fields.job?.trim() || undefined,
    nationalCode: nid || undefined,
  };
  saveSession(next);
  patchPersonProfile(session.mobile, {
    name: next.name,
    city: next.city,
    job: next.job,
    nationalCode: next.nationalCode,
  });

  const res = await gatewayFetch("me/profile", {
    method: "PUT",
    json: {
      name: next.name,
      fullName: next.name,
      city: next.city,
      job: next.job,
      ...(nid ? { nationalCode: nid } : {}),
    },
  });
  if (!res.ok) {
    return {
      ok: false,
      message: res.message || res.error || "ذخیره پروفایل ناموفق بود.",
    };
  }
  return { ok: true };
}
