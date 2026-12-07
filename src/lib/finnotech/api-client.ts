import type { FinnotechResult } from "./types";

export async function inquireService(
  serviceId: string,
  params: Record<string, string>,
  extras?: { smsAccessToken?: string; smsCode?: string }
): Promise<FinnotechResult> {
  const res = await fetch("/api/finnotech/inquire", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      serviceId,
      params,
      smsAccessToken: extras?.smsAccessToken,
      smsCode: extras?.smsCode,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok && !data.error) {
    return { ok: false, error: "خطا در ارتباط با سرور." };
  }
  return data as FinnotechResult;
}

/** Live Finnotech via vamgard Gateway — for custom UI flows (path + query/body). */
export async function inquireRaw(options: {
  method?: string;
  path: string;
  pathParams?: Record<string, string>;
  query?: Record<string, string>;
  body?: Record<string, unknown>;
  scope?: string;
  serviceId?: string;
  accessToken?: string;
}): Promise<FinnotechResult> {
  const res = await fetch("/api/finnotech/raw", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(options),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok && !data.error) {
    return { ok: false, error: "خطا در ارتباط با فینوتک." };
  }
  return data as FinnotechResult;
}

/** Live Finnotech multipart upload (OCR / video KYC) via vamgard Gateway. */
export async function inquireUpload(options: {
  method?: string;
  path: string;
  formData: FormData;
  query?: Record<string, string>;
  scope?: string;
  serviceId?: string;
}): Promise<FinnotechResult> {
  const fd = new FormData();
  fd.append("path", options.path);
  fd.append("method", options.method || "POST");
  if (options.scope) fd.append("scope", options.scope);
  if (options.serviceId) fd.append("serviceId", options.serviceId);
  if (options.query) fd.append("query", JSON.stringify(options.query));
  for (const [k, v] of options.formData.entries()) {
    fd.append(k, v);
  }

  const res = await fetch("/api/finnotech/upload", {
    method: "POST",
    body: fd,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok && !data.error) {
    return { ok: false, error: "خطا در ارتباط با فینوتک." };
  }
  return data as FinnotechResult;
}

export async function authorizeSms(
  serviceId: string,
  mobile: string,
  extras?: { scopes?: string },
) {
  const res = await fetch("/api/finnotech/sms/authorize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      serviceId,
      mobile,
      scopes: extras?.scopes,
    }),
  });
  return res.json();
}

export async function verifySms(payload: {
  serviceId: string;
  mobile: string;
  otp: string;
  trackId?: string;
  scopes?: string;
  /** National ID of the person whose data is being inquired */
  nid?: string;
  nationalCode?: string;
}) {
  const res = await fetch("/api/finnotech/sms/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}
