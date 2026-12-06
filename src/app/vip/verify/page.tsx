"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { VerifyScreen } from "../../../components/vip/VerifyScreen";
import type { InquiryId } from "../../../components/vip/inquiryData";
import { saveReport } from "../../../components/vip/resultStore";
import { mockReport } from "../../../components/vip/resultData";

function VerifyContent() {
  const router = useRouter();
  const items = (useSearchParams().get("items")?.split(",") ??
    []) as InquiryId[];

  return (
    <div className="app-bg fixed inset-0 mx-auto flex h-[100dvh] max-w-[430px] flex-col overflow-hidden sm:border-x sm:border-line/10">
      <main className="no-scrollbar flex-1 overflow-y-auto overscroll-y-contain bg-bg">
        <VerifyScreen
          items={items}
          balance={1_000_000} // موقت برای تست
          onBack={() => router.push("/vip")}
          onTopUp={() => router.push("/wallet")}
          onSubmit={async (data) => {
            // موقت: بعداً درخواست API
            await new Promise((resolve) => setTimeout(resolve, 4000));
            saveReport({
              nationalCode: data.nationalCode,
              items: data.items,
              createdAt: new Date().toISOString(),
              data: mockReport,
            });
            router.push("/vip/result");
          }}
        />
      </main>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="app-bg h-[100dvh]" />}>
      <VerifyContent />
    </Suspense>
  );
}
