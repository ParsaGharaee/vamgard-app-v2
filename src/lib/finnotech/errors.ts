const CODE_MESSAGES: Record<string, string> = {
  "401": "احراز هویت ناموفق بود. توکن یا اطلاعات کلاینت را بررسی کنید.",
  "403": "دسترسی به این سرویس مجاز نیست (Scope).",
  "404": "منبع یا سرویس یافت نشد.",
  "422": "پارامترهای ارسالی نامعتبر است.",
  "429": "تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.",
  "500": "خطای داخلی سرور فینوتک.",
  "503": "سرویس موقتاً در دسترس نیست.",
};

const MESSAGE_PATTERNS: Array<{ pattern: RegExp; message: string }> = [
  {
    pattern: /nid\s+and\s+mobile\s+is\s+not\s+match/i,
    message:
      "کد ملی با شماره موبایل مطابقت ندارد. کد ملی باید متعلق به صاحب همین سیم‌کارت باشد.",
  },
  {
    pattern: /national.?id.+mobile.+not\s+match|mobile.+national.?id.+not\s+match/i,
    message:
      "کد ملی با شماره موبایل مطابقت ندارد. کد ملی باید متعلق به صاحب همین سیم‌کارت باشد.",
  },
  {
    pattern: /invalid\s+otp|otp\s+is\s+invalid|wrong\s+otp/i,
    message: "کد تأیید واردشده اشتباه است.",
  },
  {
    pattern: /otp\s+expired|expired\s+otp/i,
    message: "کد تأیید منقضی شده است. دوباره درخواست دهید.",
  },
  {
    pattern: /invalid\s+mobile|mobile\s+is\s+invalid/i,
    message: "شماره موبایل نامعتبر است.",
  },
  {
    pattern: /invalid\s+nid|nid\s+is\s+invalid|invalid\s+national/i,
    message: "کد ملی نامعتبر است.",
  },
];

function translateKnownMessage(message?: string): string | null {
  if (!message) return null;
  for (const entry of MESSAGE_PATTERNS) {
    if (entry.pattern.test(message)) return entry.message;
  }
  return null;
}

export function mapFinnotechError(input: {
  status?: number;
  responseCode?: string;
  message?: string;
  raw?: unknown;
}): string {
  const known = translateKnownMessage(input.message);
  if (known) return known;

  if (input.message && /[\u0600-\u06FF]/.test(input.message)) return input.message;

  const statusKey = input.status ? String(input.status) : "";
  if (statusKey && CODE_MESSAGES[statusKey]) return CODE_MESSAGES[statusKey];

  if (typeof input.raw === "object" && input.raw && "error" in input.raw) {
    const err = (input.raw as { error?: { message?: string } }).error;
    const fromRaw = translateKnownMessage(err?.message);
    if (fromRaw) return fromRaw;
    if (err?.message && /[\u0600-\u06FF]/.test(err.message)) return err.message;
    if (err?.message) return err.message;
  }

  return input.message || "خطا در ارتباط با سرور فینوتک.";
}
