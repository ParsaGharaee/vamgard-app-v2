"use client";

import { useRouter } from "next/navigation";
import { InquiryScreen } from "../../components/vip/InquiryScreen";
import { BottomNav } from "@/src/components/layout/BottomNav";

export default function VipPage() {
  const router = useRouter();

  return (
    <div className="app-bg fixed inset-0 mx-auto flex h-[100dvh] max-w-[430px] flex-col overflow-hidden sm:border-x sm:border-line/10">
      <main className="no-scrollbar flex-1 overflow-y-auto overscroll-y-contain bg-bg">
        <InquiryScreen
          balance={0} // موجودی واقعی کیف پول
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
