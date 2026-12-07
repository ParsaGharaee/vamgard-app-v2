/** Convert VamYar HTML replies into clean chat text (server often returns <p>/<br>/<b>). */
export function formatVamyarMessage(raw: string): string {
  if (!raw) return "";
  let s = raw;

  // Never show model protocol JSON in the bubble (belt-and-suspenders vs server).
  if (
    /emit_loan_cards|knowledge_updates|extracted_profile|tool_calls|"intent"\s*:/i.test(s) &&
    /[{"]/.test(s)
  ) {
    const m = s.match(/"message"\s*:\s*"((?:\\.|[^"\\])*)"/);
    if (m?.[1]) {
      try {
        s = JSON.parse(`"${m[1]}"`);
      } catch {
        s = m[1].replace(/\\n/g, "\n").replace(/\\"/g, '"');
      }
    } else {
      return "متوجه شدم. یک‌بار دیگر کوتاه بپرس تا دقیق جواب بدهم.";
    }
  }

  // Decode a few common entities first (order matters for &amp;)
  s = s
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&zwnj;/gi, "\u200c");

  s = s
    .replace(/<\s*br\s*\/?\s*>/gi, "\n")
    .replace(/<\s*\/\s*p\s*>/gi, "\n")
    .replace(/<\s*p[^>]*>/gi, "")
    .replace(/<\s*\/\s*div\s*>/gi, "\n")
    .replace(/<\s*div[^>]*>/gi, "")
    .replace(/<\s*li[^>]*>/gi, "• ")
    .replace(/<\s*\/\s*li\s*>/gi, "\n")
    .replace(/<\s*\/?\s*(ul|ol)[^>]*>/gi, "\n")
    .replace(/<\s*\/?\s*(b|strong|em|i|u|span|font)[^>]*>/gi, "")
    .replace(/<\s*a[^>]*>/gi, "")
    .replace(/<\s*\/\s*a\s*>/gi, "")
    .replace(/<[^>]+>/g, "");

  return s
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
