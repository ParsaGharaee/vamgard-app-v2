import { fa } from "@/src/lib/format";
import type { Loan } from "../data";

export const money = (n: number) => fa(n.toLocaleString("en-US"));
const parse = (s: string) => Number(String(s || "").replace(/,/g, "")) || 0;

/** Empty shell — no invented conditions/docs/FAQ. Numbers come from the loan card/API only. */
export function getLoanDetail(l: Loan) {
  const monthly = parse(l.q);
  const principal = Math.max(0, (l.a || 0) * 1_000_000);
  const total = monthly > 0 && l.n > 0 ? monthly * l.n : 0;
  return {
    about: String(l.shortDescription || "").trim(),
    monthly,
    total,
    interest: total > 0 ? Math.max(0, total - principal) : 0,
    conditions: [] as { label: string; value: string }[],
    docs: [] as string[],
    steps: [] as { t: string; s: string; required?: boolean }[],
    faq: [] as { q: string; a: string }[],
  };
}
