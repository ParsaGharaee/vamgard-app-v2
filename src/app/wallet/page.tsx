"use client"
import WalletCard from "@/src/components/wallet/WalletCard";

export default function WalletPage() {
  return (
    <main className="min-h-screen bg-[#0D192B] px-3 py-8 flex flex-col w-full items-center">
    <p className="mt-10">برای مشاهده موجودی روی کیف کلیک کنید</p>
      <WalletCard
        balance={2500000}
        onCharge={() => console.log("شارژ کیف پول")}
        onTransactions={() => console.log("تراکنش‌ها")}
      />
    </main>
  );
}
