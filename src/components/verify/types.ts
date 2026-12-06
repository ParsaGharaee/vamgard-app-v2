export type BusinessType = "company" | "craft" | "license" | "other";

export type VerifyData = {
  nationalCode: string;
  video: File | null;
  businessType: BusinessType | null;
  fullName: string;
  fatherName: string;
  businessName: string;
  tradeName: string;
  activityField: string;
  birthDate: string;
  homeAddress: string;
  businessAddress: string;
  supportPhone: string;
  idCard: File | null;
  licenseDoc: File | null;
  gazette: File | null;
};

export const initialVerifyData: VerifyData = {
  nationalCode: "",
  video: null,
  businessType: null,
  fullName: "",
  fatherName: "",
  businessName: "",
  tradeName: "",
  activityField: "",
  birthDate: "",
  homeAddress: "",
  businessAddress: "",
  supportPhone: "",
  idCard: null,
  licenseDoc: null,
  gazette: null,
};

export type StepProps = {
  data: VerifyData;
  update: (patch: Partial<VerifyData>) => void;
  onNext: () => void;
};

export const STEPS = ["کد ملی", "ویدیو", "نوع کسب‌وکار", "مدارک"] as const;
