import { Check } from "lucide-react";
import { fa } from "@/src/lib/format";
import { STEPS } from "./types";

export function Stepper({ current }: { current: number }) {
  return (
    <ol className="scrollbar-hide flex items-start overflow-x-auto px-1">
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <div className="flex w-full items-center">
              <span className={`h-0.5 flex-1 ${i === 0 ? "opacity-0" : done || active ? "bg-brand" : "bg-silver/25"}`} />
              <span
                aria-current={active ? "step" : undefined}
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-black transition ${
                  done || active ? "bg-brand text-white" : "bg-tile text-silver"
                } ${active ? "ring-4 ring-brand/20" : ""}`}
              >
                {done ? <Check size={14} strokeWidth={3.5} /> : fa(i + 1)}
              </span>
              <span className={`h-0.5 flex-1 ${i === STEPS.length - 1 ? "opacity-0" : done ? "bg-brand" : "bg-silver/25"}`} />
            </div>
            <span className={`truncate text-[10px] font-bold ${active ? "text-ink" : "text-silver"}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
