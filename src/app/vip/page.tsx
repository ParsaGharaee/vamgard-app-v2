"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { InquiryScreen } from "../../components/vip/InquiryScreen";
import { BottomNav } from "@/src/components/layout/BottomNav";
import {
  loadHistory,
  selectReport,
  type Report,
} from "../../components/vip/resultStore";
import { useBalance } from "../../components/vip/mockApi";

export default function VipPage() {
  const router = useRouter();

  // TODO(backend): موجودی واقعی کیف پول (فعلاً نمایشی از mockApi)
  const { balance } = useBalance();

  // TODO(backend): تاریخچه از سرور بیاید (فعلاً از localStorage)
  const [history, setHistory] = useState<Report[]>([]);
  useEffect(() => setHistory(loadHistory()), []);

  return (
    <div className="app-bg fixed inset-0 mx-auto flex h-[100dvh] max-w-[430px] flex-col overflow-hidden sm:border-x sm:border-line/10">
      <main className="no-scrollbar flex-1 overflow-y-auto overscroll-y-contain bg-bg">
        <InquiryScreen
          balance={balance}
          history={history}
          onOpenReport={(report) => {
            selectReport(report.id);
            router.push("/vip/result");
          }}
          onTopUp={() => router.push("/wallet")} // مسیر کیف پول خودت
          onContinue={(items) =>
            router.push(`/vip/verify?items=${items.join(",")}`)
          }
        />
        {/* <BottomNav tab={tab} onChange={handleTabChange} /> */}
      </main>
    </div>
  );
}
