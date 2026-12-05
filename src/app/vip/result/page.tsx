"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ResultScreen } from "../../../components/vip/ResultScreen";
import { loadReport, type Report } from "../../../components/vip/resultStore";

export default function ResultPage() {
  const router = useRouter();
  // undefined یعنی هنوز خوانده نشده، null یعنی گزارشی وجود ندارد
  const [report, setReport] = useState<Report | null>();

  useEffect(() => setReport(loadReport()), []);

  return (
    <div className="app-bg fixed inset-0 mx-auto flex h-[100dvh] max-w-[430px] flex-col overflow-hidden sm:border-x sm:border-line/10">
      <main className="no-scrollbar flex-1 overflow-y-auto overscroll-y-contain bg-bg">
        {report && (
          <ResultScreen report={report} onNew={() => router.push("/vip")} />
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
