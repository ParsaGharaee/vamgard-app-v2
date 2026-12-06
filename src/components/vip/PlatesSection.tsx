"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { CarFront, Check, CreditCard, Loader2, Wallet } from "lucide-react";
import { money } from "./utils";
import {
  VEHICLE_DETAIL_PRICE,
  faDigits,
  fixFa,
  type VehicleDetail,
} from "./vehicleDetail";

// پلاک به همان شکل که سرویس پلاک برمی‌گرداند
export type Plate = {
  serialNumber: string | number;
  plateNumber: string;
  revoked?: boolean;
  revokedDateTime?: string;
  revokedDescription?: string | null;
};

// هرچه ResultScreen برای پرداخت جزئیات لازم دارد
export type PlatePayProps = {
  balance?: number; // موجودی کیف پول (تومان)
  onTopUp?: () => void;
  // پرداخت از کیف پول؛ باید جزئیات را با کلید شماره سریال پلاک برگرداند
  onPayWallet?: (plateIds: string[]) => Promise<Record<string, VehicleDetail>>;
  // رفتن به درگاه پرداخت (معمولاً ریدایرکت)
  onPayGateway?: (plateIds: string[]) => void | Promise<void>;
  // جزئیات پلاک‌هایی که قبلاً پرداخت شده‌اند (کلید = شماره سریال)
  vehicleDetails?: Record<string, VehicleDetail>;
};

const idOf = (p: Plate) => String(p.serialNumber);

const gDate = (v?: string) => {
  const d = new Date(v ?? "");
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("fa-IR");
};

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-[11.5px]">
      <span className="shrink-0 text-silver">{label}</span>
      <span className="min-w-0 break-words text-left font-bold">{value}</span>
    </div>
  );
}

/* ---------- بخش پلاک‌ها ---------- */

export function PlatesSection({
  plates,
  balance = 0,
  onTopUp,
  onPayWallet,
  onPayGateway,
  vehicleDetails,
}: { plates: Plate[] } & PlatePayProps) {
  // جزئیاتی که در همین نشست پرداخت شده‌اند
  const [extra, setExtra] = useState<Record<string, VehicleDetail>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [payIds, setPayIds] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const details = { ...vehicleDetails, ...extra };
  // فقط پلاک فعالی که جزئیاتش هنوز گرفته نشده قابل استعلام است
  const payable = plates.filter((p) => !p.revoked && !details[idOf(p)]);
  // انتخاب‌هایی که هنوز قابل پرداخت‌اند (پلاکی که جزئیاتش آمده از انتخاب بیرون می‌رود)
  const activeSelected = selected.filter((id) =>
    payable.some((p) => idOf(p) === id),
  );
  const allSelected =
    payable.length > 0 &&
    payable.every((p) => activeSelected.includes(idOf(p)));

  const openPay = (ids: string[]) => {
    setError("");
    setPayIds(ids);
  };
  const closePay = useCallback(() => {
    setPayIds(null);
    setError("");
  }, []);

  const toggle = (id: string) =>
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  const toggleAll = () => setSelected(allSelected ? [] : payable.map(idOf));

  const payWallet = async () => {
    if (!payIds || busy) return;
    if (!onPayWallet) {
      setError("پرداخت از کیف پول در دسترس نیست.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await onPayWallet(payIds);
      if (res) setExtra((prev) => ({ ...prev, ...res }));
      setSelected((prev) => prev.filter((id) => !payIds.includes(id)));
      setPayIds(null);
    } catch {
      setError(
        "پرداخت یا دریافت اطلاعات با خطا مواجه شد. لطفاً دوباره تلاش کنید.",
      );
    } finally {
      setBusy(false);
    }
  };

  const payGateway = () => {
    if (!payIds || busy) return;
    onPayGateway?.(payIds);
    setPayIds(null);
  };

  return (
    <>
      {payable.length > 1 && (
        <div className="flex items-center justify-between rounded-2xl bg-brand/10 px-3 py-2">
          <span className="text-[11px] text-silver">
            استعلام جزئیات چند پلاک با هم
          </span>
          <button
            type="button"
            onClick={toggleAll}
            className="text-xs font-bold text-accent"
          >
            {allSelected ? "لغو همه" : "انتخاب همه"}
          </button>
        </div>
      )}

      {plates.map((p) => {
        const id = idOf(p);
        const detail = details[id];
        const canPay = !p.revoked && !detail;
        const isSelected = selected.includes(id);

        const badge = (
          <span className="whitespace-pre rounded-lg border-2 border-current border-r-[10px] border-r-blue-700 px-3 py-1.5 text-sm font-black">
            {p.plateNumber}
          </span>
        );

        return (
          <div
            key={id}
            className={`rounded-2xl border p-3 transition ${
              isSelected
                ? "border-brand ring-2 ring-brand/40"
                : "border-silver/20"
            }`}
          >
            <div className="flex items-center justify-between gap-2 pb-2">
              {/* زدن روی پلاک، مودال پرداخت را باز می‌کند */}
              {canPay ? (
                <button
                  type="button"
                  onClick={() => openPay([id])}
                  aria-label="استعلام جزئیات این پلاک"
                  className="active:scale-95"
                >
                  {badge}
                </button>
              ) : (
                badge
              )}

              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                    p.revoked
                      ? "bg-silver/15 text-silver"
                      : "bg-emerald-500/10 text-emerald-600"
                  }`}
                >
                  {p.revoked ? "فک‌شده" : "فعال"}
                </span>
                {canPay && (
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    aria-label="انتخاب پلاک"
                    onClick={() => toggle(id)}
                    className={`grid h-6 w-6 place-items-center rounded-full border-2 transition ${
                      isSelected
                        ? "border-brand bg-brand text-white"
                        : "border-silver/40"
                    }`}
                  >
                    {isSelected && <Check size={14} strokeWidth={3.5} />}
                  </button>
                )}
              </div>
            </div>

            <div className="divide-y divide-silver/10">
              {p.revoked && (
                <Row label="تاریخ فک" value={gDate(p.revokedDateTime)} />
              )}
              {p.revokedDescription && (
                <Row label="توضیح" value={p.revokedDescription} />
              )}
              <Row label="شماره سریال" value={faDigits(p.serialNumber)} />
            </div>

            {canPay && (
              <button
                type="button"
                onClick={() => openPay([id])}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-brand py-2.5 text-xs font-black text-white transition active:scale-[0.98]"
              >
                <CarFront size={15} />
                استعلام جزئیات خودرو · {money(VEHICLE_DETAIL_PRICE)} تومان
              </button>
            )}

            {detail && <VehicleDetailCard detail={detail} />}
          </div>
        );
      })}

      {/* نوار استعلام گروهی */}
      {activeSelected.length > 0 && (
        <div className="surface sticky bottom-3 z-20 rounded-3xl border border-brand/30 p-3.5 shadow-xl">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-[10.5px] text-silver">
                جزئیات {faDigits(activeSelected.length)} پلاک
              </div>
              <div className="text-xl font-black text-accent">
                {money(activeSelected.length * VEHICLE_DETAIL_PRICE)}{" "}
                <span className="text-[11px] text-silver">تومان</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openPay(activeSelected)}
              className="rounded-2xl bg-brand px-4 py-2.5 text-xs font-black text-white transition active:scale-95"
            >
              استعلام انتخابی‌ها
            </button>
          </div>
        </div>
      )}

      {payIds && (
        <PayModal
          count={payIds.length}
          balance={balance}
          busy={busy}
          error={error}
          onWallet={payWallet}
          onGateway={payGateway}
          onTopUp={onTopUp}
          onClose={closePay}
        />
      )}
    </>
  );
}

/* ---------- کارت جزئیات خودرو ---------- */

function VehicleDetailCard({ detail: d }: { detail: VehicleDetail }) {
  const fields: [string, string][] = [
    ["سازنده", fixFa(d.systemByInsuranceCompany)],
    ["تیپ", faDigits(fixFa(d.tipByInsuranceCompany))],
    ["رنگ", fixFa(d.mainColor)],
    ["شرکت بیمه", fixFa(d.insuranceCompanyTitle)],
    ["ظرفیت", faDigits(fixFa(d.capacity))],
    ["تعداد سیلندر", faDigits(d.cylinderNo)],
    ["تعداد محور", faDigits(d.axelNo)],
    ["تعداد چرخ", faDigits(d.wheelNo)],
  ];

  const codes: [string, string][] = [
    ["شماره شاسی", d.chassisNumber],
    ["شماره موتور", d.engineNumber],
    ["VIN", d.vin],
  ];

  return (
    <div className="mt-3 rounded-2xl bg-brand/5 p-3">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-1.5 text-xs font-extrabold">
          <CarFront size={14} className="text-accent" />
          مشخصات فنی خودرو
        </h4>
        <span dir="ltr" className="text-[9.5px] text-silver">
          {d.trackId}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-2">
        {fields.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-brand/10 px-3 py-2">
            <dt className="text-[9.5px] text-silver">{label}</dt>
            <dd className="mt-0.5 text-[11.5px] font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>

      <dl className="mt-2 space-y-2">
        {codes.map(([label, value]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-3 rounded-xl border border-silver/20 px-3 py-2"
          >
            <dt className="shrink-0 text-[10px] text-silver">{label}</dt>
            <dd
              dir="ltr"
              className="min-w-0 break-all text-left font-mono text-[11px] font-bold"
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ---------- مودال پرداخت ---------- */

function PayModal({
  count,
  balance,
  busy,
  error,
  onWallet,
  onGateway,
  onTopUp,
  onClose,
}: {
  count: number;
  balance: number;
  busy: boolean;
  error: string;
  onWallet: () => void;
  onGateway: () => void;
  onTopUp?: () => void;
  onClose: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const total = count * VEHICLE_DETAIL_PRICE;
  const shortage = Math.max(0, total - balance);

  // آخرین مقادیر را نگه می‌دارد تا افکت دوباره اجرا نشود
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const busyRef = useRef(busy);
  busyRef.current = busy;

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyRef.current) closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (typeof document === "undefined") return null;

  // پورتال: داخل کارت‌های blur/transform، fixed درست کار نمی‌کند
  return createPortal(
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pay-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center "
    >
      <div
        onClick={() => !busy && onClose()}
        className={`absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      />

      <div
        className={`surface relative max-h-[92vh] w-full max-w-sm overflow-y-auto scrollbar-hide  rounded-t-[32px] p-6 pt-7 text-center shadow-2xl transition-all duration-300 sm:rounded-[32px] ${
          visible
            ? "translate-y-0 opacity-100"
            : "translate-y-10 opacity-0 sm:scale-95"
        }`}
      >
        <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-brand/10" />
        <div className="pointer-events-none absolute -left-8 top-20 h-20 w-20 rounded-full border-[10px] border-brand/10" />

        {/* آیکن */}
        <div className="relative mx-auto grid h-20 w-20 place-items-center">
          <span className="absolute inset-0 rounded-full bg-brand/10" />
          <span className="absolute inset-2 rounded-full bg-brand/15" />
          <span className="relative grid h-14 w-14 place-items-center rounded-full bg-brand text-white shadow-lg">
            <CarFront size={26} />
          </span>
        </div>

        <h3 id="pay-modal-title" className="relative mt-5 text-base font-black">
          استعلام جزئیات خودرو
        </h3>
        <p className="relative mt-2 text-xs leading-6 text-silver">
          هزینه‌ی استعلام هر پلاک {money(VEHICLE_DETAIL_PRICE)} تومان است.
        </p>

        {/* محاسبه‌ی هزینه */}
        <div className="relative mt-5 rounded-2xl bg-brand/10 p-3.5 text-right">
          <div className="flex items-center justify-between text-xs text-silver">
            <span>تعداد پلاک</span>
            <span className="font-bold text-current">{faDigits(count)}</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs text-silver">
            <span>هزینه‌ی هر پلاک</span>
            <span className="font-bold text-current">
              {money(VEHICLE_DETAIL_PRICE)} تومان
            </span>
          </div>
          <div className="my-3 border-t border-dashed border-silver/30" />
          <div className="flex items-end justify-between">
            <span className="text-xs font-bold">مبلغ قابل پرداخت</span>
            <span className="text-xl font-black text-accent">
              {money(total)}{" "}
              <span className="text-[11px] font-medium text-silver">تومان</span>
            </span>
          </div>
        </div>

        {/* موجودی کیف پول */}
        <div className="relative mt-3 flex items-center justify-between rounded-2xl border border-silver/20 px-3.5 py-2.5 text-xs">
          <span className="flex items-center gap-2 text-silver">
            <Wallet size={16} className="text-accent" />
            موجودی کیف پول
          </span>
          <span className="font-black">{money(balance)} تومان</span>
        </div>

        {error && (
          <p
            role="alert"
            className="relative mt-3 text-[11px] font-bold text-red-500"
          >
            {error}
          </p>
        )}

        {/* دکمه‌ها */}
        <div className="relative mt-5 flex flex-col gap-2">
          {shortage > 0 ? (
            <button
              type="button"
              onClick={onTopUp}
              className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-accent py-3 text-sm font-black text-onaccent transition active:scale-[0.98]"
            >
              <Wallet size={16} />
              افزایش {money(shortage)} تومان به کیف پول
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={onWallet}
              className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-brand py-3 text-sm font-black text-white transition active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Wallet size={16} />
              )}
              {busy ? "در حال دریافت اطلاعات..." : "پرداخت از کیف پول"}
            </button>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={onGateway}
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-brand/40 py-3 text-sm font-black text-accent transition active:scale-[0.98] disabled:opacity-40"
          >
            <CreditCard size={16} />
            پرداخت مستقیم از درگاه
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="w-full rounded-2xl py-3 text-sm font-bold text-silver transition active:scale-[0.98] disabled:opacity-40"
          >
            انصراف
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
