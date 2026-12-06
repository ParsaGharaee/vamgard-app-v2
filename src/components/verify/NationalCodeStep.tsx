"use client";

import { useState } from "react";
import { CheckCircle2, IdCard } from "lucide-react";
import { VamButton } from "@/src/components/services/shared";
import { isValidNationalCode, toEnDigits } from "./nationalCode";
import { checkNationalCodeMobile } from "./verifyApi";
import { TextField } from "./fields";
import type { StepProps } from "./types";
import { fa } from "@/src/lib/format";

export function NationalCodeStep({
  data,
  update,
  onNext,
  mobile,
}: StepProps & { mobile: string }) {
  const [showErrors, setShowErrors] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const valid = isValidNationalCode(data.nationalCode);
  const formatError = showErrors && !valid ? "کد ملی معتبر نیست." : undefined;

  const handleNext = async () => {
    setShowErrors(true);
    setServerError(null);
    if (!valid) return;

    setLoading(true);
    const res = await checkNationalCodeMobile(data.nationalCode, mobile);
    setLoading(false);

    if (!res.ok) {
      setServerError(res.message ?? "شماره موبایل با کد ملی مطابقت ندارد.");
      return;
    }
    onNext();
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-2xl bg-brand/10 text-brand">
          <IdCard size={18} />
        </span>
        <div>
          <h2 className="text-sm font-extrabold text-ink">احراز کد ملی</h2>
          <p className="text-[11px] text-silver">
            برای شروع، کد ملی ۱۰ رقمی خود را وارد کنید.
          </p>
        </div>
      </div>

      <TextField
        label="کد ملی خودتان"
        required
        ltr
        inputMode="numeric"
        maxLength={10}
        value={data.nationalCode}
        onChange={(v) =>
          update({ nationalCode: toEnDigits(v).replace(/\D/g, "") })
        }
        error={formatError ?? serverError ?? undefined}
        hint={valid ? "کد ملی معتبر است." : undefined}
      />

      {valid && !serverError && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-3 text-xs font-bold text-emerald-500">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>
            کد ملی <span dir="ltr">{fa(data.nationalCode)}</span> با شماره{" "}
            {fa(mobile)} بررسی می‌شود.
          </span>
        </div>
      )}

      <VamButton loading={loading} onClick={handleNext}>
        ادامه
      </VamButton>
    </section>
  );
}
