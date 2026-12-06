const FA = "۰۱۲۳۴۵۶۷۸۹";
const AR = "٠١٢٣٤٥٦٧٨٩";

/** تبدیل ارقام فارسی/عربی به انگلیسی */
export const toEnDigits = (s: string) =>
  s
    .replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)));

/** اعتبارسنجی کد ملی با الگوریتم رسمی */
export function isValidNationalCode(input: string) {
  const code = toEnDigits(input);
  if (!/^\d{10}$/.test(code) || /^(\d)\1{9}$/.test(code)) return false;

  const sum = [...code.slice(0, 9)].reduce(
    (acc, d, i) => acc + Number(d) * (10 - i),
    0,
  );
  const r = sum % 11;
  const check = Number(code[9]);
  return r < 2 ? check === r : check === 11 - r;
}
