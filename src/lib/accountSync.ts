import { gatewayFetch } from "@/src/lib/gateway/client";
import { gradeFromScore, loadSession, saveSession } from "@/src/lib/session";
import { syncWalletFromGateway } from "@/src/lib/walletLive";
import { replaceServiceHistoryFromServer, replaceCreditHistoryFromServer } from "@/src/lib/historyStore";
import { isAppTestMode } from "@/src/lib/appTestMode";
import { seedServicePrices } from "@/src/lib/servicePricing";
import {
  FINNOTECH_CLIENT_NID,
  loadPersonProfile,
  patchPersonProfile,
  scrubClientNidFromSession,
} from "@/src/lib/profileIdentity";

function faDate(iso?: string | null) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
      .format(new Date(iso))
      .replace("،", " ·");
  } catch {
    return iso;
  }
}

type MeProfile = {
  user?: {
    name?: string;
    mobile?: string;
    city?: string;
    job?: string;
    nationalCode?: string;
  };
  name?: string;
  city?: string;
  job?: string;
  nationalCode?: string;
  mobile?: string;
  credit?: { score?: number; ratingLabel?: string } | null;
};

type MeCredit = {
  hasScore?: boolean;
  score?: number;
  ratingLabel?: string;
  history?: { score?: number; ratingLabel?: string; atUtc?: string }[];
  hasPanelHistory?: boolean;
};

type MeHistoryItem = {
  id?: string;
  serviceId?: string;
  title?: string;
  summary?: string;
  amountToman?: number;
  atUtc?: string;
  href?: string;
  kind?: string;
};

/** After OTP login (or app resume): pull profile, credit, wallet, activity from bank panel. */
export async function syncAccountFromGateway(): Promise<{ ok: boolean }> {
  const session = loadSession();
  if (!session.loggedIn || !session.sessionToken) return { ok: false };

  const [profileRes, creditRes, historyRes, pricingRes] = await Promise.all([
    gatewayFetch<MeProfile>("me/profile"),
    gatewayFetch<MeCredit>("me/credit"),
    gatewayFetch<{ items?: MeHistoryItem[] }>("me/history"),
    gatewayFetch<{ prices?: { key?: string; priceToman?: number }[] }>("services/pricing", { noSession: true }),
  ]);

  void syncWalletFromGateway();

  if (pricingRes.ok && Array.isArray(pricingRes.data.prices)) {
    seedServicePrices(pricingRes.data.prices);
  }

  scrubClientNidFromSession();
  const next = { ...loadSession(), loggedIn: true as const };

  if (profileRes.ok) {
    const u = profileRes.data.user || profileRes.data;
    const serverMobile = String(u.mobile || profileRes.data.mobile || "").replace(/\D/g, "");
    const localMobile = String(next.mobile || "").replace(/\D/g, "");
    // Guard: never apply another account's profile onto this device session.
    if (serverMobile && localMobile) {
      const a = serverMobile.slice(-10);
      const b = localMobile.slice(-10);
      if (a && b && a !== b) {
        return { ok: false };
      }
    }

    next.name = u.name || profileRes.data.name || next.name;
    next.mobile = u.mobile || profileRes.data.mobile || next.mobile;
    next.city = u.city || profileRes.data.city || undefined;
    next.job = u.job || profileRes.data.job || undefined;
    // Never keep another visitor's local NID — server (then this-mobile vault) only.
    // Also never accept Finnotech client company NID as a person identity.
    const rawServerNid = String(
      u.nationalCode || profileRes.data.nationalCode || "",
    ).replace(/\D/g, "");
    const serverNid =
      rawServerNid && rawServerNid !== FINNOTECH_CLIENT_NID
        ? rawServerNid
        : undefined;
    const vault = loadPersonProfile(next.mobile);
    const vaultNid =
      vault.nationalCode && vault.nationalCode !== FINNOTECH_CLIENT_NID
        ? vault.nationalCode
        : undefined;
    next.nationalCode = serverNid || vaultNid || undefined;
    if (serverNid || next.city || next.job || next.name) {
      patchPersonProfile(next.mobile, {
        nationalCode: next.nationalCode,
        city: next.city,
        job: next.job,
        name: next.name,
      });
    }
    const flatCredit = profileRes.data.credit;
    if (flatCredit?.score != null) {
      next.creditScore = flatCredit.score;
      next.creditGrade = flatCredit.ratingLabel || gradeFromScore(flatCredit.score);
    }
  } else {
    // Offline / failed profile: restore only this mobile's vault, never a stale shared field.
    const vault = loadPersonProfile(next.mobile);
    next.nationalCode = vault.nationalCode || undefined;
    next.city = next.city || vault.city;
    next.job = next.job || vault.job;
    if ((!next.name || next.name === "کاربر وام‌گرد") && vault.name) {
      next.name = vault.name;
    }
  }

  if (creditRes.ok) {
    if (creditRes.data.hasScore && typeof creditRes.data.score === "number") {
      next.creditScore = creditRes.data.score;
      next.creditGrade = creditRes.data.ratingLabel || gradeFromScore(creditRes.data.score);
    }
    // Test sandbox: do not overwrite local QA history with live bank-panel rows.
    if (!isAppTestMode()) {
      const points = (creditRes.data.history || [])
        .filter((h) => typeof h.score === "number")
        .map((h, i) => ({
          id: `cr-sync-${i}-${h.atUtc || i}`,
          date: faDate(h.atUtc),
          score: h.score as number,
          grade: h.ratingLabel || gradeFromScore(h.score as number),
          riskLabel: h.ratingLabel || "—",
          facilitiesCount: 0,
          bouncedCheques: 0,
        }));
      replaceCreditHistoryFromServer(points);
    }
  }

  if (historyRes.ok && !isAppTestMode()) {
    const rows = (historyRes.data.items || []).map((item, i) => ({
      id: item.id || `hist-sync-${i}`,
      serviceId: item.serviceId || "service",
      title: item.title || "فعالیت",
      href: item.href || "/profile/history",
      date: faDate(item.atUtc),
      amountToman: Number(item.amountToman || 0),
      summary: item.summary || "—",
      rows: [
        { label: "سرویس", value: item.title || "—" },
        { label: "نتیجه", value: item.summary || "—" },
        { label: "تاریخ", value: faDate(item.atUtc) },
      ],
    }));
    replaceServiceHistoryFromServer(rows);
  }

  saveSession(next);
  return { ok: true };
}
