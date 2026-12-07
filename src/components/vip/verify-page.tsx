"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { VerifyScreen } from "./VerifyScreen";
import type { InquiryId } from "./inquiryData";

function VerifyContent() {
  const router = useRouter();
  // شناسه‌ی استعلام‌ها از آدرس خوانده می‌شود: ?items=loans,sana
  const items = (useSearchParams().get("items")?.split(",") ??
    []) as InquiryId[];

  return (
    <div className="app-bg fixed inset-0 mx-auto flex h-[100dvh] max-w-[430px] flex-col overflow-hidden sm:border-x sm:border-line/10">
      <main className="no-scrollbar flex-1 overflow-y-auto overscroll-y-contain bg-bg">
        <VerifyScreen
          items={items}
          balance={0} // موجودی واقعی کیف پول
          onBack={() => router.push("/?tab=vip")}
          onTopUp={() => router.push("/wallet")} // مسیر کیف پول خودت
          onSubmit={async (data) => {
            console.log(data);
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
