export type HistoryExportRow = {
  label: string;
  value: string;
};

export type ServiceHistoryItem = {
  id: string;
  serviceId: string;
  title: string;
  href: string;
  date: string;
  amountToman: number;
  summary: string;
  rows: HistoryExportRow[];
  /** Local QA — excluded from any live/stats rollups. */
  isTest?: boolean;
};

export type CreditHistoryPoint = {
  id: string;
  date: string;
  score: number;
  grade: string;
  riskLabel: string;
  facilitiesCount: number;
  bouncedCheques: number;
};

export type SupportTicket = {
  id: string;
  subject: string;
  message: string;
  date: string;
  status: "در حال بررسی" | "پاسخ داده شده";
};

const SERVICE_HISTORY_KEY = "vamgard_service_history_v1";
const CREDIT_HISTORY_KEY = "vamgard_credit_history_v1";
const TICKETS_KEY = "vamgard_support_tickets_v1";

function nowJalali() {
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
    return "امروز";
  }
}

export function loadServiceHistory(): ServiceHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SERVICE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Never surface local QA / sample rows in the activity feed.
    return parsed.filter((item) => item && !item.isTest && !String(item.title || "").startsWith("[تست]"));
  } catch {
    return [];
  }
}

export function replaceServiceHistoryFromServer(items: ServiceHistoryItem[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SERVICE_HISTORY_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("vamgard-history"));
}

export function replaceCreditHistoryFromServer(points: CreditHistoryPoint[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(CREDIT_HISTORY_KEY, JSON.stringify(points));
  window.dispatchEvent(new Event("vamgard-history"));
}

export function addServiceHistory(
  item: Omit<ServiceHistoryItem, "id" | "date">,
) {
  if (typeof window === "undefined") return;
  const list = loadServiceHistory();
  const test =
    typeof process !== "undefined" &&
    ["1", "true", "yes", "on"].includes(
      String(process.env.NEXT_PUBLIC_APP_TEST_MODE || "")
        .trim()
        .toLowerCase(),
    );
  const next: ServiceHistoryItem = {
    ...item,
    id: `hist-${Date.now()}`,
    date: nowJalali(),
    isTest: test || item.isTest || undefined,
    title: test && !item.title.startsWith("[تست]") ? `[تست] ${item.title}` : item.title,
  };
  localStorage.setItem(SERVICE_HISTORY_KEY, JSON.stringify([next, ...list]));
  window.dispatchEvent(new Event("vamgard-history"));
}

export function loadCreditHistory(): CreditHistoryPoint[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CREDIT_HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addCreditHistory(
  point: Omit<CreditHistoryPoint, "id" | "date">,
) {
  if (typeof window === "undefined") return [];
  const list = loadCreditHistory();
  const next: CreditHistoryPoint = {
    ...point,
    id: `cr-${Date.now()}`,
    date: nowJalali(),
  };
  const updated = [...list, next];
  localStorage.setItem(CREDIT_HISTORY_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event("vamgard-history"));
  return updated;
}

export function loadTickets(): SupportTicket[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(TICKETS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addTicket(subject: string, message: string): SupportTicket[] {
  const list = loadTickets();
  const next: SupportTicket = {
    id: `tk-${Date.now()}`,
    subject,
    message,
    date: nowJalali(),
    status: "در حال بررسی",
  };
  const updated = [next, ...list];
  if (typeof window !== "undefined") {
    localStorage.setItem(TICKETS_KEY, JSON.stringify(updated));
  }
  return updated;
}
