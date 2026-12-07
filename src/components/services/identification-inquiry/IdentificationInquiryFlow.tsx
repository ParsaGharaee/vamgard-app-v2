"use client";
import { useState } from "react";
import {
  UserCheck,
  ShieldAlert,
  ShieldCheck,
  UserX,
  Calendar,
  BookUser,
  Building,
} from "lucide-react";
import { InfoRow, ServiceHeader, VamButton } from "../shared";
import {
  NationalCodeInput,
  isValidNationalCode,
} from "../shared/inputs/NationalCodeInput";
import {
  BirthDateInput,
  isValidBirthDate,
} from "../shared/inputs/BirthDateInput";
import { fa } from "@/src/lib/format";
import { inquireRaw } from "@/src/lib/finnotech/api-client";

interface IdentificationResult {
  firstName: string;
  lastName: string;
  birthDate: string;
  fatherName: string;
  deathStatus: string;
  nationalId: string;
  gender: string;
  identityNo: number | string;
  identitySeri: string;
  identitySerial: string;
  officeName: string;
  officeCode: string;
  trackingCode: string | null;
  operationStatus: string | null;
}

const formatCompactJalali = (raw?: string) => {
  if (!raw) return "—";
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 8) {
    return fa(`${digits.slice(0, 4)}/${digits.slice(4, 6)}/${digits.slice(6, 8)}`);
  }
  return fa(raw);
};

const pick = <T,>(...values: T[]): T | undefined =>
  values.find((v) => v !== undefined && v !== null && String(v).trim() !== "");

export default function IdentificationInquiryFlow() {
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState("");
  const [showFormErrors, setShowFormErrors] = useState(false);

  const [nationalCode, setNationalCode] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [result, setResult] = useState<IdentificationResult | null>(null);
  const [trackId, setTrackId] = useState("");

  const handleInquiry = async () => {
    setGeneralError("");
    setShowFormErrors(true);

    if (!isValidNationalCode(nationalCode) || !isValidBirthDate(birthDate)) {
      return;
    }

    setLoading(true);
    try {
      const callInquiry = (query: Record<string, string>) =>
        inquireRaw({
          method: "GET",
          path: "/kyc/v2/clients/{clientId}/identificationInquiry",
          query,
        });

      let live = await callInquiry({
        nationalCode: String(nationalCode),
        birthDate: String(birthDate),
      });

      if (!live.ok) {
        live = await callInquiry({
          nationalCode: String(nationalCode),
          birthdate: String(birthDate),
        });
      }

      if (!live.ok) {
        throw new Error(
          typeof live.error === "string" ? live.error : "خطا در استعلام فینوتک",
        );
      }

      const payload = (live.result as any)?.result ?? (live.result as any) ?? {};
      const normalized: IdentificationResult = {
        firstName: String(pick(payload.firstName, payload.name) || "—"),
        lastName: String(pick(payload.lastName, payload.familyName) || "—"),
        birthDate: String(pick(payload.birthDate, payload.birthdate) || birthDate),
        fatherName: String(pick(payload.fatherName, payload.father) || "—"),
        deathStatus: String(pick(payload.deathStatus, payload.status) || "نامشخص"),
        nationalId: String(pick(payload.nationalId, payload.nationalCode, nationalCode) || nationalCode),
        gender: String(pick(payload.gender, payload.sex) || "—"),
        identityNo: String(
          pick(
            payload.identityNo,
            payload.identityNumber,
            payload.shenasnameNo,
            payload.shenasnameNumber,
          ) || "—",
        ),
        identitySeri: String(
          pick(payload.identitySeri, payload.identitySeries, payload.seri) || "—",
        ),
        identitySerial: String(
          pick(payload.identitySerial, payload.serial, payload.shenasnameSerial) || "—",
        ),
        officeName: String(
          pick(payload.officeName, payload.issueOfficeName, payload.cityName) || "—",
        ),
        officeCode: String(
          pick(payload.officeCode, payload.issueOfficeCode, payload.cityCode) || "—",
        ),
        trackingCode: pick(payload.trackingCode, payload.referenceNumber, null) ?? null,
        operationStatus: pick(payload.operationStatus, payload.message, null) ?? null,
      };
      setTrackId(String(live.trackId || payload.trackingCode || ""));
      setResult(normalized);
      setShowFormErrors(false);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : "خطا در استعلام اطلاعات هویتی. لطفاً مجدداً تلاش کنید.";
      setGeneralError(message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setNationalCode("");
    setBirthDate("");
    setResult(null);
    setTrackId("");
    setShowFormErrors(false);
    setGeneralError("");
  };

  const cleanDeathStatus = result?.deathStatus?.trim() || "";
  const isAlive = cleanDeathStatus === "زنده";

  return (
    <div className="bg-bg min-h-screen text-ink pb-10">
      <ServiceHeader title="استعلام اطلاعات هویتی" />

      <div className="px-4 mt-6">
        {generalError && !result && (
          <div className="bg-red-500/10 text-red-500 text-xs font-bold p-3.5 rounded-2xl mb-5 text-right flex items-center gap-2 animate-in fade-in">
            <ShieldAlert size={18} />
            {generalError}
          </div>
        )}

        {/* فرم ورودی */}
        {!result && (
          <div className="animate-in slide-in-from-right-4 fade-in duration-300">
            <p className="text-xs text-silver leading-6 mb-6 text-right px-1">
              کد ملی ۱۰ رقمی و تاریخ تولد فرد را وارد کنید تا مشخصات هویتی و اطلاعات شناسنامه‌ای از سامانه ثبت احوال نمایش داده شود.
            </p>

            <NationalCodeInput
              value={nationalCode}
              onChange={setNationalCode}
              showErrors={showFormErrors}
            />

            <BirthDateInput
              value={birthDate}
              onChange={setBirthDate}
              showErrors={showFormErrors}
            />

            <div className="mt-6">
              <VamButton loading={loading} onClick={handleInquiry}>
                استعلام اطلاعات هویتی
              </VamButton>
            </div>
          </div>
        )}

        {/* نمایش نتیجه */}
        {result && (
          <div className="animate-in zoom-in-95 fade-in duration-500 space-y-4">
            {/* کارت مشخصات فردی */}
            <div className="surface p-5 rounded-[28px] border border-line/5 shadow-lg shadow-brand/5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-[15px] font-extrabold">
                  <UserCheck size={18} className="text-brand" />
                  <span>مشخصات فردی</span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    isAlive
                      ? "bg-emerald-500/10 text-emerald-500"
                      : "bg-red-500/10 text-red-500"
                  }`}
                >
                  {isAlive ? <ShieldCheck size={13} /> : <UserX size={13} />}
                  {cleanDeathStatus || "نامشخص"}
                </span>
              </div>

              <div className="p-4 rounded-2xl mb-4 bg-brand/5 border border-brand/15 text-center">
                <div className="text-base font-black text-ink">
                  {result.firstName} {result.lastName}
                </div>
                <div className="text-[11px] font-bold text-silver mt-1">
                  فرزند {result.fatherName} · {result.gender}
                </div>
              </div>

              <InfoRow label="نام" value={result.firstName} />
              <InfoRow label="نام خانوادگی" value={result.lastName} />
              <InfoRow label="نام پدر" value={result.fatherName} />
              <InfoRow label="کد ملی" value={fa(result.nationalId)} />
              <InfoRow label="جنسیت" value={result.gender} />
              <InfoRow
                label="تاریخ تولد"
                value={
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={13} className="text-silver" />
                    {formatCompactJalali(result.birthDate)}
                  </span>
                }
              />
            </div>

            {/* کارت مشخصات شناسنامه‌ای */}
            <div className="surface p-5 rounded-[28px] border border-line/5 shadow-sm">
              <div className="flex items-center gap-2 text-[15px] font-extrabold mb-3">
                <BookUser size={18} className="text-brand" />
                <span>اطلاعات شناسنامه و صدور</span>
              </div>

              <InfoRow
                label="شماره شناسنامه"
                value={fa(result.identityNo)}
              />
              <InfoRow
                label="سری و سریال شناسنامه"
                value={`${fa(result.identitySeri)} / ${fa(result.identitySerial)}`}
              />
              <InfoRow
                label="محل صدور"
                value={
                  <span className="inline-flex items-center gap-1">
                    <Building size={13} className="text-silver" />
                    {result.officeName}
                  </span>
                }
              />
              <InfoRow label="کد اداره ثبت" value={fa(result.officeCode)} />
              {result.trackingCode && (
                <InfoRow
                  label="کد رهگیری ثبت احوال"
                  value={fa(result.trackingCode)}
                />
              )}
              {result.operationStatus && (
                <InfoRow label="وضعیت درخواست" value={result.operationStatus} />
              )}
              <InfoRow
                label="کد پیگیری استعلام"
                value={
                  <span className="font-mono text-[11px]" dir="ltr">
                    #{trackId.slice(0, 12).toUpperCase()}
                  </span>
                }
              />
            </div>

            <button
              onClick={resetForm}
              className="w-full bg-tile text-ink rounded-xl py-3.5 text-sm font-bold active:scale-95 transition-transform"
            >
              استعلام جدید
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
