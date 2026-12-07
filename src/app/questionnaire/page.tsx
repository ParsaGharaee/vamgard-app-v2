"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { InfoRow, ServiceHeader, Stepper, VamButton } from "@/src/components/services/shared";
import { Card } from "@/src/components/ui/Card";
import { PayOrWalletModal, tryDirectWalletSpend } from "@/src/components/pay/PayOrWalletModal";
import { ServicePriceBar } from "@/src/components/pay/ServicePriceBar";
import { ResultExport } from "@/src/components/pay/ResultExport";
import { loadSession } from "@/src/lib/session";
import { addServiceHistory } from "@/src/lib/historyStore";
import { fa } from "@/src/lib/format";
import { LoginSheet } from "@/src/components/auth/LoginSheet";
import { getServicePriceToman } from "@/src/lib/servicePricing";

const STEPS = ["هدف", "مبلغ", "مدت", "درآمد", "نتیجه"];

const PURPOSES = ["خرید خودرو", "مسکن", "تعمیرات", "سرمایه در گردش", "سایر"];
const AMOUNTS = ["۵۰ میلیون", "۱۰۰ میلیون", "۳۰۰ میلیون", "۵۰۰ میلیون+", "نامشخص"];
const TERMS = ["۱۲ ماه", "۲۴ ماه", "۳۶ ماه", "۴۸+ ماه"];

export default function QuestionnairePage() {
  const router = useRouter();
  const questionnairePrice = getServicePriceToman("questionnaire");
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState({
    purpose: "",
    amount: "",
    term: "",
    income: "",
  });

  const [needLogin, setNeedLogin] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [done, setDone] = useState(false);

  const pick = (key: keyof typeof answers, value: string) => {
    setAnswers((a) => ({ ...a, [key]: value }));
  };

  const next = () => setStep((s) => Math.min(STEPS.length, s + 1));
  const back = () => setStep((s) => Math.max(1, s - 1));

  const completeQuestionnaire = () => {
    try {
      localStorage.setItem("vamgard_questionnaire_v1", JSON.stringify(answers));
    } catch {
      /* ignore */
    }
    addServiceHistory({
      serviceId: "questionnaire",
      title: "پرسشنامه کشف وام",
      href: "/questionnaire",
      amountToman: questionnairePrice,
      summary: `${answers.purpose} · ${answers.amount}`,
      rows: [
        { label: "هدف وام", value: answers.purpose },
        { label: "مبلغ درخواستی", value: answers.amount },
        { label: "مدت بازپرداخت", value: answers.term },
        { label: "درآمد ماهانه", value: `${fa(Number(answers.income || 0).toLocaleString("en-US"))} تومان` },
      ],
    });
    setDone(true);
  };

  const proceedToPayment = async () => {
    const spent = await tryDirectWalletSpend(questionnairePrice, "پرسشنامه کشف وام");
    if (spent) completeQuestionnaire();
    else setPayOpen(true);
  };

  const finish = () => {
    if (!loadSession().loggedIn) {
      setNeedLogin(true);
      return;
    }
    void proceedToPayment();
  };

  return (
    <div className="app-bg relative mx-auto flex h-screen max-w-[430px] flex-col overflow-hidden text-ink sm:shadow-[0_0_60px_rgba(8,123,255,.25)]">
      <ServiceHeader title="پرسشنامه مالی" />

      <main className="flex-1 overflow-y-auto px-4 pb-12 no-scrollbar">
        <div className="mt-4">
          <Stepper steps={STEPS} currentStep={step} />
        </div>

        {step === 1 && (
          <Card className="mt-8 space-y-3 p-4">
            <h2 className="text-sm font-extrabold">هدف شما از دریافت تسهیلات چیست؟</h2>
            <OptionGrid options={PURPOSES} value={answers.purpose} onPick={(v) => pick("purpose", v)} />
            <VamButton disabled={!answers.purpose} onClick={next}>
              ادامه
            </VamButton>
          </Card>
        )}

        {step === 2 && (
          <Card className="mt-8 space-y-3 p-4">
            <h2 className="text-sm font-extrabold">مبلغ تقریبی مورد نیاز</h2>
            <OptionGrid options={AMOUNTS} value={answers.amount} onPick={(v) => pick("amount", v)} />
            <NavRow back={back} next={next} nextDisabled={!answers.amount} />
          </Card>
        )}

        {step === 3 && (
          <Card className="mt-8 space-y-3 p-4">
            <h2 className="text-sm font-extrabold">مدت بازپرداخت مد نظر</h2>
            <OptionGrid options={TERMS} value={answers.term} onPick={(v) => pick("term", v)} />
            <NavRow back={back} next={next} nextDisabled={!answers.term} />
          </Card>
        )}

        {step === 4 && (
          <Card className="mt-8 space-y-3 p-4">
            <h2 className="text-sm font-extrabold">درآمد ماهانه شما چقدر است؟ (تومان)</h2>
            <input
              value={fa(answers.income)}
              onChange={(e) => pick("income", e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              placeholder="مثال: ۲۵۰۰۰۰۰۰"
              className="surface w-full rounded-2xl border border-line/10 px-3.5 py-3 text-sm font-bold outline-none focus:border-brand"
            />
            <NavRow back={back} next={next} nextDisabled={answers.income.length < 4} />
          </Card>
        )}

        {step === 5 && !done && (
          <Card className="mt-8 space-y-3 p-4">
            <h2 className="text-sm font-extrabold">خلاصه پاسخ‌های شما</h2>
            <InfoRow label="هدف وام" value={answers.purpose} />
            <InfoRow label="مبلغ تقریبی" value={answers.amount} />
            <InfoRow label="مدت بازپرداخت" value={answers.term} />
            <InfoRow
              label="درآمد ماهانه"
              value={`${fa(Number(answers.income || 0).toLocaleString("en-US"))} تومان`}
            />

            <div className="pt-2">
              <ServicePriceBar
                priceToman={questionnairePrice}
                serviceTitle="پرسشنامه کشف وام"
              />
              <VamButton onClick={finish}>پرداخت و مشاهده پیشنهادهای مالی</VamButton>
            </div>
          </Card>
        )}

        {step === 5 && done && (
          <Card className="mt-8 space-y-3 p-5 text-center animate-in zoom-in-95">
            <ShieldCheck size={36} className="mx-auto text-emerald-500" />
            <h2 className="text-base font-black text-emerald-500">تحلیل پرسشنامه آماده شد</h2>
            <p className="text-xs leading-6 text-silver">
              بر اساس درآمد و شرایط شما، ۳ پیشنهاد مالی متناسب با هدف «{answers.purpose}» آماده شده است.
            </p>

            <ResultExport
              title="نتیجه پرسشنامه کشف وام"
              fileName="vamgard-questionnaire"
              rows={[
                { label: "هدف وام", value: answers.purpose },
                { label: "مبلغ درخواستی", value: answers.amount },
                { label: "مدت بازپرداخت", value: answers.term },
                { label: "درآمد ماهانه", value: `${fa(Number(answers.income || 0).toLocaleString("en-US"))} تومان` },
              ]}
            />

            <VamButton onClick={() => router.push("/?tab=loans")}>
              مشاهده پیشنهادها
            </VamButton>
          </Card>
        )}
      </main>
<LoginSheet
  open={needLogin}
  onClose={() => setNeedLogin(false)}
  title="ورود برای مشاهده نتیجه پرسشنامه"
  subtitle="ابتدا وارد حساب کاربری شوید؛ سپس بلافاصله به مرحله پرداخت هدایت می‌شوید."
  onSuccess={() => {
    void proceedToPayment();
  }}
/>
      <PayOrWalletModal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        amountToman={questionnairePrice}
        serviceTitle="پرسشنامه کشف وام"
        onPaid={completeQuestionnaire}
      />
    </div>
  );
}

function OptionGrid({
  options,
  value,
  onPick,
}: {
  options: string[];
  value: string;
  onPick: (v: string) => void;
}) {
  return (
    <div className="grid gap-2">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onPick(o)}
          className={`rounded-2xl border px-4 py-3 text-right text-sm font-bold transition ${
            value === o ? "border-brand bg-brand/10 text-brand" : "border-line/10 surface"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

function NavRow({
  back,
  next,
  nextDisabled,
}: {
  back: () => void;
  next: () => void;
  nextDisabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <VamButton type="button" className="!bg-tile !text-ink !shadow-none" onClick={back}>
        قبلی
      </VamButton>
      <VamButton type="button" disabled={nextDisabled} onClick={next}>
        بعدی
      </VamButton>
    </div>
  );
}