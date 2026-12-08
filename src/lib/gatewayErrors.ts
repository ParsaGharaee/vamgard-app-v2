import { clearSession } from "@/src/lib/session";

const AUTH_CODES = new Set([
  "session_required",
  "session_invalid",
  "session_expired",
  "unauthorized",
]);

/** Map gateway error codes to Persian; clear local session on auth failure. */
export function humanizeGatewayError(
  error?: string | null,
  message?: string | null,
): string {
  const code = (error || "").trim().toLowerCase();
  if (AUTH_CODES.has(code) || code.includes("session")) {
    try {
      clearSession();
    } catch {
      /* ignore */
    }
    return "نشست شما منقضی شده؛ دوباره با پیامک وارد شوید.";
  }
  if (code === "insufficient_balance") return "موجودی کیف پول کافی نیست.";
  if (code === "amount_too_low") return message || "مبلغ شارژ کمتر از حداقل مجاز است.";
  if (code === "amount_invalid") return "مبلغ نامعتبر است.";
  if (code === "national_code_invalid" || code === "invalid_nid") {
    return message && /[\u0600-\u06FF]/.test(message)
      ? message
      : "کد ملی باید ۱۰ رقم معتبر باشد.";
  }
  if (message && !/^[a-z0-9_]+$/i.test(message)) return message;
  if (error && !/^[a-z0-9_]+$/i.test(error)) return error;
  return message || error || "خطایی رخ داد. دوباره تلاش کنید.";
}

export function isSessionError(error?: string | null): boolean {
  const code = (error || "").trim().toLowerCase();
  return AUTH_CODES.has(code) || code.includes("session");
}
