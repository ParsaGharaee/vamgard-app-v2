import { CheckCircle2 } from "lucide-react";
import { VamButton } from "@/src/components/services/shared";

export function SuccessStep({ onDone }: { onDone: () => void }) {
  return (
    <section className="flex flex-col items-center py-10 text-center animate-in zoom-in-95 duration-200">
      <span className="grid h-20 w-20 place-items-center rounded-full bg-emerald-500/15 text-emerald-500">
        <CheckCircle2 size={44} />
      </span>
      <h2 className="mt-5 text-base font-black text-ink">اطلاعات شما ارسال شد</h2>
      <p className="mt-2 max-w-[280px] text-xs leading-6 text-silver">
        مدارک شما در حال بررسی است. پس از تأیید، می‌توانید استعلام را انجام دهید.
      </p>
      <div className="mt-8 w-full">
        <VamButton onClick={onDone}>بازگشت</VamButton>
      </div>
    </section>
  );
}
