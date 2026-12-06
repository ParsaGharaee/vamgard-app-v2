"use client";

import { useState } from "react";
import { VamButton } from "@/src/components/services/shared";
import { toEnDigits } from "./nationalCode";
import { FileField, TextAreaField, TextField } from "./fields";
import type { VerifyData } from "./types";

type Props = {
  data: VerifyData;
  update: (patch: Partial<VerifyData>) => void;
  onSubmit: () => Promise<void>;
};

type Errors = Partial<Record<keyof VerifyData, string>>;

const REQUIRED = "این فیلد الزامی است.";

function validate(d: VerifyData): Errors {
  const e: Errors = {};
  const must = (k: keyof VerifyData) => {
    const v = d[k];
    if (v === null || (typeof v === "string" && !v.trim())) e[k] = REQUIRED;
  };

  (
    [
      "fullName",
      "fatherName",
      "businessName",
      "tradeName",
      "activityField",
      "birthDate",
      "homeAddress",
      "businessAddress",
      "supportPhone",
      "idCard",
      "licenseDoc",
    ] as const
  ).forEach(must);
  if (d.businessType === "company") must("gazette");

  if (!e.birthDate && !/^\d{4}\/\d{2}\/\d{2}$/.test(toEnDigits(d.birthDate))) {
    e.birthDate = "تاریخ را به شکل ۱۳۶۵/۰۵/۱۵ وارد کنید.";
  }
  if (!e.supportPhone && !/^0\d{10}$/.test(toEnDigits(d.supportPhone))) {
    e.supportPhone = "شماره تماس معتبر نیست.";
  }
  return e;
}

export function DetailsStep({ data, update, onSubmit }: Props) {
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isCompany = data.businessType === "company";

  const set =
    <K extends keyof VerifyData>(key: K) =>
    (value: VerifyData[K]) => {
      update({ [key]: value } as Partial<VerifyData>);
      if (errors[key]) setErrors((p) => ({ ...p, [key]: undefined }));
    };

  const handleSubmit = async () => {
    const found = validate(data);
    setErrors(found);
    setSubmitError(null);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      await onSubmit();
    } catch {
      setSubmitError("ارسال اطلاعات انجام نشد. دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-sm font-extrabold text-ink">
          تکمیل اطلاعات و مدارک
        </h2>
        <p className="text-[11px] text-silver">
          اطلاعات باید با مدارک بارگذاری‌شده مطابقت داشته باشد.
        </p>
      </div>

      <TextField
        label="نام و نام خانوادگی"
        required
        value={data.fullName}
        onChange={set("fullName")}
        error={errors.fullName}
      />
      <TextField
        label="نام پدر"
        required
        value={data.fatherName}
        onChange={set("fatherName")}
        error={errors.fatherName}
      />
      <TextField
        label="کد ملی"
        ltr
        readOnly
        value={data.nationalCode}
        onChange={() => {}}
        hint="این کد ملی در مرحله‌ی اول تأیید شده است."
      />
      <TextField
        label="نام شرکت / کسب و کار"
        required
        value={data.businessName}
        onChange={set("businessName")}
        error={errors.businessName}
      />
      <TextField
        label="نام تجاری کسب و کار"
        required
        value={data.tradeName}
        onChange={set("tradeName")}
        error={errors.tradeName}
      />
      <TextField
        label="حوزه فعالیت اقتصادی"
        required
        value={data.activityField}
        onChange={set("activityField")}
        error={errors.activityField}
      />
      <TextField
        label="تاریخ تولد"
        required
        ltr
        inputMode="numeric"
        placeholder="1365/05/15"
        maxLength={10}
        value={data.birthDate}
        onChange={set("birthDate")}
        error={errors.birthDate}
      />
      <TextAreaField
        label="آدرس سکونت"
        required
        value={data.homeAddress}
        onChange={set("homeAddress")}
        error={errors.homeAddress}
      />
      <TextAreaField
        label="آدرس کسب و کار"
        required
        value={data.businessAddress}
        onChange={set("businessAddress")}
        error={errors.businessAddress}
      />
      <TextField
        label="شماره موبایل یا تلفن برای پشتیبانی"
        required
        ltr
        inputMode="tel"
        maxLength={11}
        placeholder="09123456789"
        value={data.supportPhone}
        onChange={set("supportPhone")}
        error={errors.supportPhone}
      />

      <FileField
        label="تصویر کارت ملی یا شناسنامه شخص متقاضی"
        required
        value={data.idCard}
        onChange={set("idCard")}
        error={errors.idCard}
      />
      <FileField
        label="تصویر یا PDF پروانه، مجوز صنفی و یا اساسنامه شرکت"
        required
        value={data.licenseDoc}
        onChange={set("licenseDoc")}
        error={errors.licenseDoc}
      />
      {isCompany && (
        <FileField
          label="تصویر یا PDF آخرین روزنامه رسمی شرکت"
          required
          hint="برای شرکت‌ها اجباری است."
          value={data.gazette}
          onChange={set("gazette")}
          error={errors.gazette}
        />
      )}

      {submitError && (
        <p className="text-center text-xs font-bold text-red-500">
          {submitError}
        </p>
      )}

      <VamButton loading={loading} onClick={handleSubmit}>
        ارسال اطلاعات و مدارک برای بررسی
      </VamButton>
      <p className="text-center text-[10.5px] leading-5 text-silver">
        تمام اطلاعات و مدارک شما نزد ما محفوظ است. پس از بررسی، نتیجه به شما
        اطلاع داده می‌شود.
      </p>
    </section>
  );
}
