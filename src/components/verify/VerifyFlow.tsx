"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { loadSession } from "@/src/lib/session";
import {
  isVerified,
  loadVerifyItems,
  markVerified,
  submitVerification,
} from "./verifyApi";
import { Stepper } from "./Stepper";
import { BusinessTypeStep } from "./BusinessTypeStep";
import { ConsentVideoStep } from "./ConsentVideoStep";
import { DetailsStep } from "./DetailsStep";
import { NationalCodeStep } from "./NationalCodeStep";
import { initialVerifyData, STEPS, type VerifyData } from "./types";

const VIP_PATH = "/vip";

export function VerifyFlow() {
  const router = useRouter();
  const [mobile, setMobile] = useState<string | null>(null); // null = هنوز session بررسی نشده
  const [step, setStep] = useState(0);
  const [data, setData] = useState<VerifyData>(initialVerifyData);

  // فقط کاربر لاگین‌شده؛ کاربرِ قبلاً تأییدشده مستقیم به /vip می‌رود
  useEffect(() => {
    const session = loadSession();
    if (!session.loggedIn) {
      router.replace("/");
      return;
    }
    if (isVerified()) {
      router.replace(VIP_PATH);
      return;
    }
    setMobile(session.mobile ?? "");
  }, [router]);

  // با هر تغییر مرحله به بالای صفحه برگرد
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  const update = useCallback(
    (patch: Partial<VerifyData>) => setData((p) => ({ ...p, ...patch })),
    [],
  );
  const next = useCallback(
    () => setStep((s) => Math.min(s + 1, STEPS.length - 1)),
    [],
  );
  const back = () => (step > 0 ? setStep((s) => s - 1) : router.back());

  // ارسال مدارک → ثبت وضعیت تأیید → رفتن به مراحل استعلام
  const handleSubmit = async () => {
    await submitVerification(data, loadVerifyItems());
    markVerified();
    router.replace(VIP_PATH);
  };

  if (mobile === null) return null;

  const common = { data, update, onNext: next };

  return (
    <div dir="rtl" className="mx-auto min-h-dvh w-full max-w-[430px] bg-bg">
      <header className="sticky top-0 z-20 bg-bg/95 px-4 pb-3 pt-4 backdrop-blur">
        <div className="mb-4 flex items-center gap-2">
          <button
            type="button"
            onClick={back}
            aria-label="بازگشت"
            className="grid h-9 w-9 place-items-center rounded-full bg-tile text-ink transition-transform active:scale-95"
          >
            <ArrowRight size={18} />
          </button>
          <h1 className="text-base font-black text-ink">
            احراز هویت و ثبت اطلاعات
          </h1>
        </div>
        <Stepper current={step} />
      </header>

      <main className="scrollbar-hide px-4 pb-10 pt-3">
        <div key={step} className="animate-in fade-in duration-200">
          {step === 0 ? (
            <NationalCodeStep {...common} mobile={mobile} />
          ) : step === 1 ? (
            <ConsentVideoStep {...common} />
          ) : step === 2 ? (
            <BusinessTypeStep {...common} />
          ) : (
            <DetailsStep data={data} update={update} onSubmit={handleSubmit} />
          )}
        </div>
      </main>
    </div>
  );
}
