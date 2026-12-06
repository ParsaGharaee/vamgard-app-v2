import type { InquiryId } from "./inquiryData";
import type { ReportData } from "./resultData";
import type { VehicleDetail } from "./vehicleDetail";

export type Report = {
  id: string;
  nationalCode: string;
  phone?: string; // فقط اگر استعلام‌ها شماره خواسته باشند
  items: InquiryId[]; // استعلام‌های درخواستی
  createdAt: string; // ISO
  data: ReportData;
  // جزئیات پلاک‌های پرداخت‌شده؛ کلید = شماره سریال پلاک
  vehicleDetails?: Record<string, VehicleDetail>;
};

// تاریخچه فقط همین‌قدر نگه داشته و نمایش داده می‌شود
export const HISTORY_HOURS = 48;

// TODO(backend): تاریخچه باید از سرور خوانده شود (GET /api/inquiries?hours=48).
// فعلاً در localStorage می‌ماند تا کل مسیر بدون بک‌اند قابل تست باشد.
const HISTORY_KEY = "inquiry-history";
// گزارشی که صفحه‌ی نتیجه باز می‌کند (فقط تا بسته‌شدن تب)
const CURRENT_KEY = "inquiry-current-id";

export const newReportId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function readAll(): Report[] {
  try {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
    if (!Array.isArray(list)) return [];
    const min = Date.now() - HISTORY_HOURS * 3_600_000;
    return list.filter((r: Report) => new Date(r.createdAt).getTime() >= min);
  } catch {
    return [];
  }
}

function writeAll(list: Report[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
  } catch {
    // حافظه پر یا غیرفعال است؛ تاریخچه ذخیره نمی‌شود
  }
}

// جدیدترین گزارش اول
export const loadHistory = (): Report[] => readAll();

// ذخیره‌ی گزارش جدید و انتخاب آن برای نمایش
export function saveReport(report: Report) {
  writeAll([report, ...readAll().filter((r) => r.id !== report.id)]);
  selectReport(report.id);
}

// باز کردن یک گزارش قدیمی از تاریخچه
export function selectReport(id: string) {
  try {
    sessionStorage.setItem(CURRENT_KEY, id);
  } catch {
    // sessionStorage در دسترس نیست
  }
}

export function loadReport(): Report | null {
  try {
    const id = sessionStorage.getItem(CURRENT_KEY);
    return readAll().find((r) => r.id === id) ?? null;
  } catch {
    return null;
  }
}

// اضافه‌کردن جزئیات پلاک‌های پرداخت‌شده به گزارش و ذخیره‌ی آن
// TODO(backend): با API واقعی، جزئیات هر گزارش از سرور خوانده می‌شود
export function addVehicleDetails(
  id: string,
  details: Record<string, VehicleDetail>,
): Report | null {
  const list = readAll();
  const index = list.findIndex((r) => r.id === id);
  if (index === -1) return null;

  const next: Report = {
    ...list[index],
    vehicleDetails: { ...list[index].vehicleDetails, ...details },
  };
  list[index] = next;
  writeAll(list);
  return next;
}
