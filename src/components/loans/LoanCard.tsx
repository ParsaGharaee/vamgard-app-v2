"use client";

import { BANKS } from "@/src/lib/constants/banks";
import { Bank, Card } from "../ui";
import type { Loan } from "./data";
import { fa } from "@/src/lib/format";
import Link from "next/link";

type LoanCardProps = { loan: Loan; requested: boolean; onRequest: () => void };

export function LoanCard({ loan: l, requested: done, onRequest }: LoanCardProps) {
  const bankLabel = l.bankName || BANKS[l.bank]?.n || "بانک";

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <Bank k={l.bank} size={48} logoUrl={l.logoUrl} name={bankLabel} />
          <div className="min-w-0 text-right">
            <div className="line-clamp-2 font-bold leading-6">{l.t}</div>
            <div className="mt-0.5 text-xs text-silver">
              {bankLabel} · {l.cat}
            </div>
          </div>
        </div>
        <span className="shrink-0 rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-onaccent">
          ٪ {fa(l.r)} سالانه
        </span>
      </div>

      {l.shortDescription && (
        <p className="mt-3 line-clamp-2 text-[11px] leading-5 text-silver">{l.shortDescription}</p>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-tile/50 p-3 text-center">
        <div>
          <div className="text-[11px] text-silver">مبلغ</div>
          <div className="mt-1 text-sm font-extrabold">
            {l.a > 0 ? `${fa(l.a)} میلیون` : "—"}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-silver">مدت</div>
          <div className="mt-1 text-sm font-extrabold">{fa(l.n)} ماه</div>
        </div>
        <div>
          <div className="text-[11px] text-silver">قسط ماهانه</div>
          <div className="mt-1 text-sm font-extrabold">{fa(l.q)}</div>
        </div>
      </div>

      <Link
        href={`/loans/${encodeURIComponent(l.id)}`}
        className="mt-4 block w-full rounded-xl bg-brand py-2.5 text-center text-sm font-bold text-white"
      >
        بررسی شرایط و درخواست
      </Link>

      {done ? null : (
        <button
          type="button"
          onClick={onRequest}
          className="mt-2 w-full text-center text-[11px] font-bold text-silver"
        >
          یادآوری برای بعد
        </button>
      )}
    </Card>
  );
}
