"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ResultScreen } from "../../../components/vip/ResultScreen";
import {
  addVehicleDetails,
  loadReport,
  type Report,
} from "../../../components/vip/resultStore";
import {
  payVehicleDetailsViaGateway,
  payVehicleDetailsWithWallet,
  topUpWallet,
  useBalance,
} from "../../../components/vip/mockApi";
import type { VehicleDetail } from "../../../components/vip/vehicleDetail";

export default function ResultPage() {
  const router = useRouter();
  // undefined یعنی هنوز خوانده نشده، null یعنی گزارشی وجود ندارد
  const [report, setReport] = useState<Report | null>();
  // TODO(backend): موجودی واقعی کیف پول (همان منبعی که صفحه‌ی /vip استفاده می‌کند)
  const { balance, refresh } = useBalance();

  useEffect(() => setReport(loadReport()), []);

  // ذخیره‌ی جزئیات پرداخت‌شده در گزارش تا با باز کردن دوباره هم بماند
  const saveDetails = (details: Record<string, VehicleDetail>) => {
    if (!report) return;
    const next = addVehicleDetails(report.id, details);
    if (next) setReport(next);
  };

  // پرداخت از کیف پول
  const payWallet = async (plateIds: string[]) => {
    const details = await payVehicleDetailsWithWallet(plateIds);
    refresh();
    saveDetails(details);
    return details;
  };

  // پرداخت از درگاه
  // TODO(backend): به‌جای این، ریدایرکت به درگاه و گرفتن جزئیات بعد از برگشت
  const payGateway = async (plateIds: string[]) => {
    const details = await payVehicleDetailsViaGateway(plateIds);
    if (details) saveDetails(details);
  };

  // TODO(backend): به صفحه‌ی واقعی افزایش موجودی بروید، مثلاً router.push("/vip/topup")
  const topUp = () => {
    topUpWallet(500_000);
    refresh();
  };

  return (
    <div className="app-bg fixed inset-0 mx-auto flex h-[100dvh] max-w-[430px] flex-col overflow-hidden sm:border-x sm:border-line/10">
      <main className="no-scrollbar flex-1 overflow-y-auto overscroll-y-contain bg-bg">
        {report && (
          <ResultScreen
            report={report}
            onNew={() => router.push("/vip")}
            balance={balance}
            onTopUp={topUp}
            onPayWallet={payWallet}
            onPayGateway={payGateway}
            vehicleDetails={report.vehicleDetails}
          />
        )}
        {report === null && (
          <div dir="rtl" className="p-8 text-center text-sm">
            <p>گزارشی برای نمایش وجود ندارد.</p>
            <button
              onClick={() => router.push("/vip")}
              className="mt-4 font-bold text-accent"
            >
              شروع استعلام
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
