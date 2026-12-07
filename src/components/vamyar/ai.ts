import { loans } from "@/src/components/loans/data";
import { fa } from "@/src/lib/format";
import type { IconKey } from "@/src/lib/constants/icons";
import { gatewayFetch } from "@/src/lib/gateway/client";
import { loadSession } from "@/src/lib/session";
import { formatVamyarMessage } from "./formatMessage";

export type VamyarLoanCard = {
  id: string;
  title: string;
  slug?: string;
  bankName?: string;
  bankLogoUrl?: string;
  matchPercent?: number;
  maxAmountTomans?: number;
  monthlyInstallmentTomans?: number;
  repaymentMonths?: number;
  interestRate?: number;
  detailUrl?: string;
};

export type Msg = {
  id: number;
  me: boolean;
  text: string;
  loanIds?: string[];
  loanCards?: VamyarLoanCard[];
  done?: boolean;
};

export const PROMPTS: { t: string; s: string; ic: IconKey }[] = [
  { t: "وام مناسب من کدومه؟", s: "پیشنهاد بر اساس شرایطت", ic: "bank" },
  { t: "برنامه تأمین ۳۰۰ میلیون", s: "تا ۶ ماه آینده", ic: "chart" },
  { t: "قسط وام رو حساب کن", s: "مبلغ و مدت بده", ic: "calendar" },
  { t: "پس‌انداز یا وام؟", s: "مقایسه‌ی هوشمند", ic: "coins" },
];

export function mockReply(q: string): { text: string; loanIds?: string[]; loanCards?: VamyarLoanCard[] } {
  if (q.includes("قسط")) {
    return {
      text: `برای محاسبه‌ی دقیق قسط، مبلغ و مدت وام رو بگو.\n\nمثلاً برای ${fa(300)} میلیون تومان در ${fa(36)} ماه با سود ${fa(23)}٪، قسط ماهانه حدود ${fa("11,800,000")} تومان می‌شه.`,
    };
  }
  if (q.includes("مناسب") || q.includes("وام")) {
    const top = [...loans].sort((a, b) => b.ok - a.ok).slice(0, 2);
    return {
      text: "با توجه به رتبه‌ی اعتباری تخمینی‌ات، این دو وام بیشترین شانس تأیید رو دارن. برای نتیجه‌ی دقیق‌تر، قبل از درخواست اعتبارسنجی رو هم انجام بده.",
      loanIds: top.map((l) => l.id),
      loanCards: top.map((l) => ({
        id: l.id,
        title: l.t,
        bankName: l.bank,
        matchPercent: l.ok,
        maxAmountTomans: l.a * 1_000_000,
        monthlyInstallmentTomans: Number(String(l.q).replace(/,/g, "")) || undefined,
        repaymentMonths: l.n,
        interestRate: l.r,
        detailUrl: `/loans/${l.id}`,
      })),
    };
  }
  if (q.includes("انداز")) {
    return {
      text: "اگه هدفت کوتاه‌مدته و مبلغ کمیه، پس‌انداز ریسک کمتری داره.\nولی برای هزینه‌های بزرگ مثل خودرو یا مسکن، وام با اقساط بلندمدت فشار نقدی رو کم می‌کنه.\n\nاگه بگی هدفت چیه و تا کی می‌خوای بهش برسی، مقایسه‌ی دقیق‌تری می‌کنم.",
    };
  }
  if (q.includes("۳۰۰") || q.includes("300")) {
    return {
      text: `برای تأمین ${fa(300)} میلیون تا ۶ ماه:\n• ماهانه حدود ${fa(50)} میلیون پس‌انداز لازمه\n• یا یه وام ${fa(300)} میلیونی با اقساط بلندمدت بگیری\n• یا ترکیب هر دو\n\nمی‌خوای وام‌های مناسب این مبلغ رو نشونت بدم؟`,
    };
  }
  return {
    text: "سوالت رو متوجه شدم. می‌تونم درباره‌ی وام، اقساط، اعتبارسنجی و برنامه‌ی مالی کمکت کنم. یه کم بیشتر توضیح بده تا دقیق‌تر جواب بدم.",
  };
}

function stableSessionId(): string {
  if (typeof window === "undefined") return "server-placeholder-0000";
  const key = "vamgard_vamyar_sid";
  let sid = localStorage.getItem(key);
  if (!sid || sid.length < 16) {
    sid = `app-${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`;
    localStorage.setItem(key, sid);
  }
  // Gateway SafeId: 16–64 chars [A-Za-z0-9-] — never send opaque auth tokens as sessionId.
  if (!/^[A-Za-z0-9-]{16,64}$/.test(sid)) {
    sid = `app-${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`;
    localStorage.setItem(key, sid);
  }
  return sid;
}

type GatewayLoanCard = {
  id?: number | string;
  title?: string;
  slug?: string;
  bankName?: string;
  bankLogoUrl?: string;
  matchPercent?: number;
  maxAmountTomans?: number;
  monthlyInstallmentTomans?: number;
  repaymentMonths?: number;
  interestRate?: number;
  detailUrl?: string;
};

function mapLoanCards(cards?: GatewayLoanCard[] | null): VamyarLoanCard[] | undefined {
  if (!cards?.length) return undefined;
  return cards
    .map((c) => {
      const id = c.id != null ? String(c.id) : "";
      if (!id && !c.title) return null;
      return {
        id: id || c.slug || c.title || "loan",
        title: c.title || `وام ${id}`,
        slug: c.slug,
        bankName: c.bankName,
        bankLogoUrl: c.bankLogoUrl,
        matchPercent: c.matchPercent,
        maxAmountTomans: c.maxAmountTomans,
        monthlyInstallmentTomans: c.monthlyInstallmentTomans,
        repaymentMonths: c.repaymentMonths,
        interestRate: c.interestRate,
        detailUrl: c.detailUrl || (c.slug ? `https://vamgard.org/loans/${c.slug}` : id ? `https://vamgard.org/loans/${id}` : undefined),
      } satisfies VamyarLoanCard;
    })
    .filter(Boolean) as VamyarLoanCard[];
}

/** Try live VamYar via gateway; fall back to local mock. */
export async function replyForQuestion(q: string): Promise<{
  text: string;
  loanIds?: string[];
  loanCards?: VamyarLoanCard[];
  fromGateway: boolean;
}> {
  const session = loadSession();
  const res = await gatewayFetch<{ message?: string; loanCards?: GatewayLoanCard[] }>("vamyar/chat", {
    method: "POST",
    json: {
      message: q,
      // Always use a stable device chat id — auth session tokens are not SafeId-shaped.
      sessionId: stableSessionId(),
      mobile: session.mobile,
    },
  });

  if (res.ok && typeof res.data.message === "string" && res.data.message.trim()) {
    const cleaned = formatVamyarMessage(res.data.message);
    // Guard only coding-persona leaks (anashid-coding). Plain Anashid+system is fine.
    if (/موتور\s*کدنویسی|coding engine|I am a coding|برای نوشتن کد طراحی/i.test(cleaned)) {
      const mock = mockReply(q);
      return {
        text: mock.text,
        loanIds: mock.loanIds,
        loanCards: mock.loanCards,
        fromGateway: false,
      };
    }
    const loanCards = mapLoanCards(res.data.loanCards);
    return {
      text: cleaned,
      loanIds: loanCards?.map((c) => c.id),
      loanCards,
      fromGateway: true,
    };
  }

  const mock = mockReply(q);
  const hint =
    res.error || res.message
      ? `\n\n(اتصال به وام‌یار وام‌گرد برقرار نشد: ${res.error || res.message})`
      : "\n\n(پاسخ موقت آفلاین — سرور وام‌گرد در دسترس نبود.)";
  return {
    text: mock.text + hint,
    loanIds: mock.loanIds,
    loanCards: mock.loanCards,
    fromGateway: false,
  };
}
