import {
  CarFront,
  FileX2,
  Fingerprint,
  Handshake,
  Landmark,
  ReceiptText,
  type LucideIcon,
} from "lucide-react";

// شناسه‌ی هر استعلام (برای ارسال به سرور)
export type InquiryId =
  | "bouncedCheque"
  | "loans"
  | "guarantees"
  | "sana"
  | "vehiclePlate"
  | "taxDebt";

export type InquiryItem = {
  id: InquiryId;
  title: string;
  desc: string;
  price: number; // تومان
  icon: LucideIcon;
  required?: boolean; // اجباری است و تیکش برداشته نمی‌شود
  defaultSelected?: boolean; // در شروع تیک خورده باشد
  wide?: boolean; // کارت تمام‌عرض
  minBalance?: number; // حداقل موجودی لازم برای این استعلام
  needsPhone?: boolean; // نیاز به شماره تماس دارد (مودال هشدار + فیلد تماس در مرحله‌ی بعد)
  // توضیحات تکمیلی (بازشونده)
  details?: {
    steps: { title: string; desc: string; price: number }[];
    notes: string[];
  };
};

// لیست کارت‌های استعلام؛ ترتیب همین آرایه در صفحه نمایش داده می‌شود
export const inquiryItems: InquiryItem[] = [
  {
    id: "bouncedCheque",
    title: "چک برگشتی",
    desc: "رنگ وضعیت و فهرست چک‌های برگشتی با جزئیات کامل",
    price: 44_500,
    icon: FileX2,
    required: true,
    defaultSelected: true,
    wide: true,
  },
  {
    id: "loans",
    title: "تسهیلات بانکی",
    desc: "تسهیلات فعال با جزئیات اقساط ماهانه و دیرکرد",
    price: 43_000,
    icon: Landmark,
    defaultSelected: true,
  },
  {
    id: "guarantees",
    title: "ضمانت‌ها",
    desc: "تسهیلاتی که این شخص ضامن آن‌ها شده است",
    price: 20_000,
    icon: Handshake,
    defaultSelected: true,
  },
  {
    id: "sana",
    title: "ثنا",
    desc: "وضعیت ثبت‌نام در سامانه ثنا",
    price: 2_000,
    icon: Fingerprint,
    defaultSelected: true,
  },
  {
    id: "taxDebt",
    title: "بدهی مالیاتی",
    desc: "بدهی مالیاتی بر اساس سال مالی و علت بدهی",
    price: 42_000,
    icon: ReceiptText,
  },
  {
    id: "vehiclePlate",
    title: "پلاک خودرو",
    desc: "پلاک‌های فعال همراه با نام، سال ساخت و ارزش فعلی خودرو",
    price: 145_000,
    icon: CarFront,
    wide: true,
    minBalance: 500_000,
    needsPhone: true,
    details: {
      steps: [
        { title: "مرحله اول", desc: "فهرست پلاک‌ها", price: 70_000 },
        {
          title: "مرحله دوم",
          desc: "نام، مدل و قیمت تخمینی (برای هر خودرو)",
          price: 75_000,
        },
      ],
      notes: [
        // ۷۰ + (۳ × ۷۵) = ۲۹۵ هزار تومان
        "مثال: برای ۳ خودرو، ۷۰ هزار تومان مرحله اول و ۲۲۵ هزار تومان مرحله دوم؛ مجموعاً ۲۹۵ هزار تومان.",
        "اگر پلاک فعالی وجود نداشته باشد، مرحله دوم لغو و ۷۵ هزار تومان به کیف پول برمی‌گردد.",
        "برای جلوگیری از اختلال، حداقل موجودی ۵۰۰ هزار تومان لازم است؛ کسر نهایی بر اساس تعداد خودرو انجام می‌شود.",
      ],
    },
  },
];
