import { useCallback, useEffect, useState } from "react";
import { inquiryItems, type InquiryId } from "./inquiryData";
import { mockReport, type ReportData } from "./resultData";
import { newReportId, type Report } from "./resultStore";
import {
  VEHICLE_DETAIL_PRICE,
  fakeVehicleDetail,
  type VehicleDetail,
} from "./vehicleDetail";

/*
 * ============================================================
 *  سرویس‌های نمایشی (بدون بک‌اند)
 *  هر تابع با TODO(backend) مشخص شده؛ فقط بدنه‌ی همان تابع
 *  با درخواست واقعی عوض شود و بقیه‌ی برنامه دست نمی‌خورد.
 * ============================================================
 */

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ---------- کیف پول ---------- */

// TODO(backend): موجودی از سرور خوانده شود (GET /api/wallet)
const WALLET_KEY = "mock-wallet-balance";
const DEFAULT_BALANCE = 1_500_000;

export function getBalance(): number {
  try {
    const v = localStorage.getItem(WALLET_KEY);
    return v === null ? DEFAULT_BALANCE : Number(v);
  } catch {
    return DEFAULT_BALANCE;
  }
}

function setBalance(value: number) {
  try {
    localStorage.setItem(WALLET_KEY, String(value));
  } catch {
    // ذخیره‌سازی در دسترس نیست
  }
}

// TODO(backend): کسر از کیف پول باید سمت سرور انجام شود
function spendFromWallet(amount: number) {
  const balance = getBalance();
  if (balance < amount) throw new Error("INSUFFICIENT_BALANCE");
  setBalance(balance - amount);
}

// TODO(backend): به‌جای این، کاربر به صفحه‌ی واقعی افزایش موجودی برود
export const topUpWallet = (amount: number) =>
  setBalance(getBalance() + amount);

// موجودی نمایشی برای صفحه‌ها؛ بعد از هر تغییر refresh() صدا زده شود
export function useBalance() {
  const [balance, set] = useState(0);
  const refresh = useCallback(() => set(getBalance()), []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  return { balance, refresh };
}

/* ---------- ثبت استعلام ---------- */

// هر استعلام کدام بخش‌های پاسخ را می‌دهد
const keysFor: Record<InquiryId, (keyof ReportData)[]> = {
  bouncedCheque: ["backCheques", "ongoingCheques", "clearedCheques"],
  loans: ["facilities"],
  guarantees: ["guarantees"],
  sana: ["sana"],
  vehiclePlate: ["plates"],
  taxDebt: ["tax"],
};

export async function submitInquiry(input: {
  nationalCode: string;
  phone: string; // خالی یعنی هیچ استعلامی شماره نخواسته
  items: InquiryId[];
}): Promise<Report> {
  // TODO(backend): POST /api/inquiries { nationalCode, phone, items }
  //  - کسر هزینه از کیف پول و دریافت پاسخ سرویس‌ها سمت سرور انجام شود
  //  - پاسخ همان شکل Report است
  await delay(2000);

  const total = inquiryItems
    .filter((i) => input.items.includes(i.id))
    .reduce((sum, i) => sum + i.price, 0);
  spendFromWallet(total);

  // شبکه‌های اجتماعی همیشه همراه گزارش است
  const data: ReportData = { socials: mockReport.socials };
  for (const id of input.items) {
    for (const key of keysFor[id]) {
      Object.assign(data, { [key]: mockReport[key] });
    }
  }

  return {
    id: newReportId(),
    nationalCode: input.nationalCode,
    phone: input.phone || undefined,
    items: input.items,
    createdAt: new Date().toISOString(),
    data,
  };
}

/* ---------- جزئیات پلاک (۷۵ هزار تومان برای هر پلاک) ---------- */

const fakeDetails = (plateIds: string[]): Record<string, VehicleDetail> =>
  Object.fromEntries(plateIds.map((id, i) => [id, fakeVehicleDetail(i)]));

// پرداخت از کیف پول
export async function payVehicleDetailsWithWallet(
  plateIds: string[],
): Promise<Record<string, VehicleDetail>> {
  // TODO(backend): POST /api/vehicle-details { plateIds, method: "wallet" }
  //  - سرور مبلغ (تعداد × VEHICLE_DETAIL_PRICE) را کم و جزئیات را برمی‌گرداند
  await delay(1200);
  spendFromWallet(plateIds.length * VEHICLE_DETAIL_PRICE);
  return fakeDetails(plateIds);
}

// پرداخت مستقیم از درگاه؛ null یعنی کاربر پرداخت را انجام نداد
export async function payVehicleDetailsViaGateway(
  plateIds: string[],
): Promise<Record<string, VehicleDetail> | null> {
  // TODO(backend): POST /api/vehicle-details { plateIds, method: "gateway" }
  //  - آدرس درگاه برگردد و کاربر ریدایرکت شود
  //  - بعد از برگشت از درگاه، جزئیات با trackId از سرور گرفته شود
  const paid = window.confirm(
    `درگاه پرداخت (نمایشی)\nمبلغ: ${(plateIds.length * VEHICLE_DETAIL_PRICE).toLocaleString("fa-IR")} تومان\n\nپرداخت موفق باشد؟`,
  );
  if (!paid) return null;
  await delay(800);
  return fakeDetails(plateIds);
}
