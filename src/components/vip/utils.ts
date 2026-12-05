// نمایش عدد با ارقام فارسی و جداکننده‌ی هزارگان
export const money = (n: number) => n.toLocaleString("fa-IR");

// تبدیل ارقام فارسی و عربی به انگلیسی و حذف هر چیز غیرعددی
export const toEnDigits = (value: string) =>
  value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\D/g, "");

// اعتبارسنجی رقم کنترلی کد ملی
export function isValidNationalCode(code: string) {
  if (!/^\d{10}$/.test(code) || /^(\d)\1{9}$/.test(code)) return false;
  const sum = [...code.slice(0, 9)].reduce((acc, d, i) => acc + Number(d) * (10 - i), 0);
  const r = sum % 11;
  return Number(code[9]) === (r < 2 ? r : 11 - r);
}

// یکسان‌سازی شماره موبایل: ارقام انگلیسی و تبدیل پیش‌شماره‌ی ۹۸ به صفر
export const normalizePhone = (value: string) =>
  toEnDigits(value)
    .replace(/^(0098|98)(?=9)/, "0")
    .replace(/^9/, "09")
    .slice(0, 11);
