import { BankKey, BANKS } from "@/src/lib/constants/banks";

export const Bank = ({
  k,
  size = 44,
  logoUrl,
  name,
}: {
  k: BankKey;
  size?: number;
  /** Prefer live logo from vamgard.org when provided */
  logoUrl?: string;
  name?: string;
}) => {
  const local = BANKS[k];
  const alt = name || local?.n || "بانک";
  const src = logoUrl || (local ? `/banks/${local.f}` : "/banks/bank-melli.png");

  return (
    <span
      style={{ width: size, height: size }}
      className="grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-sm"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} width={size * 2} height={size * 2} className="h-full w-full object-contain" />
    </span>
  );
};
