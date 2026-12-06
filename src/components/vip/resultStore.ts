import type { InquiryId } from "./inquiryData";
import type { ReportData } from "./resultData";

export type Report = {
  nationalCode: string;
  items: InquiryId[]; // استعلام‌های درخواستی
  createdAt: string;
  data: ReportData;
};

const KEY = "inquiry-report";

// گزارش فقط تا بسته‌شدن تب نگه داشته می‌شود (در آدرس صفحه قرار نمی‌گیرد)
export const saveReport = (report: Report) =>
  sessionStorage.setItem(KEY, JSON.stringify(report));

export function loadReport(): Report | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}
