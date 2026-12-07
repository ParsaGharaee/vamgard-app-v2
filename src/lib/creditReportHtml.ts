/**
 * Builds the VamGard-branded credit assessment HTML (print → PDF).
 * Field names match live Finnotech assessmentInquiry JSON (see ft-assessment-done.json).
 */

function esc(v: unknown): string {
  return String(v ?? "—")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cell(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  return esc(v);
}

function row(label: string, value: unknown): string {
  return `<tr><th>${esc(label)}</th><td>${cell(value)}</td></tr>`;
}

function pick(obj: any, ...keys: string[]): unknown {
  for (const k of keys) {
    if (obj && obj[k] != null && obj[k] !== "") return obj[k];
  }
  return undefined;
}

function asList(v: unknown): any[] {
  return Array.isArray(v) ? v : [];
}

/** Unwrap Finnotech envelope → report data object. */
export function unwrapCreditData(raw: unknown): {
  root: any;
  data: any;
  assessmentId?: string;
} {
  const root = (raw || {}) as any;
  const nested =
    root.result && typeof root.result === "object" ? root.result : root;
  const data =
    nested.data && typeof nested.data === "object"
      ? nested.data
      : root.data && typeof root.data === "object"
        ? root.data
        : nested;
  return {
    root,
    data,
    assessmentId:
      nested.assessmentId || root.assessmentId || data.assessmentId,
  };
}

export function buildCreditReportHtml(raw: unknown): string {
  const { root, data, assessmentId } = unwrapCreditData(raw);
  const reportInfo = data.reportInformation || {};
  const user = data.user || data.person || {};
  const score = data.creditScore || {};
  const dishonored = data.dishonored || {};

  const positives = asList(data.positiveSignalList);
  const attentions = asList(data.attentionSignalList);
  const factors = asList(score.scoreFactorList);
  const reasonCodes = asList(
    score.scoreReasonList || score.scoreReasonCodeList,
  );
  const facilities = asList(data.facilityList);
  const guarantees = asList(data.guaranteeList);
  const inquiriesSummary = asList(data.inquirySummaryList);
  const recentInquiries = asList(data.inquiryList || data.recentInquiryList);
  const taxes = asList(data.taxList);
  const histories = asList(data.historyList);
  const statuses = asList(data.reportedStatusList || data.statusList);

  const levelFa =
    reportInfo.reportLevelDescription ||
    pick(data, "level") ||
    pick(root, "level") ||
    "—";

  const positiveHtml = positives.length
    ? `<ul class="signals">${positives
        .map(
          (p) =>
            `<li><strong>${esc(p.title || p.name || "نشانه")}</strong>${
              p.description || p.desc
                ? ` — ${esc(p.description || p.desc)}`
                : ""
            }</li>`,
        )
        .join("")}</ul>`
    : "<p>—</p>";

  const attentionHtml = attentions.length
    ? `<ul class="signals">${attentions
        .map(
          (p) =>
            `<li><strong>${esc(p.title || p.name || "توجه")}</strong>${
              p.description || p.desc
                ? ` — ${esc(p.description || p.desc)}`
                : ""
            }</li>`,
        )
        .join("")}</ul>`
    : "";

  const factorsHtml = factors.length
    ? `<div class="table-wrap"><table><thead><tr><th>عامل</th><th>تغییر امتیاز</th><th>امتیاز تجمعی</th><th>توضیح</th></tr></thead><tbody>${factors
        .map(
          (f) =>
            `<tr><td>${cell(
              f.indicator || f.title || f.name || f.factor,
            )}</td><td>${cell(
              f.changeRate ?? f.scoreChange ?? f.change,
            )}</td><td>${cell(
              f.score ?? f.cumulativeScore,
            )}</td><td>${cell(f.description || f.desc)}</td></tr>`,
        )
        .join("")}</tbody></table></div>`
    : "<p>—</p>";

  const reasonsHtml = reasonCodes.length
    ? `<div class="table-wrap"><table><thead><tr><th>کد</th><th>شرح</th><th>ترتیب</th></tr></thead><tbody>${reasonCodes
        .map(
          (r, i) =>
            `<tr><td>${cell(r.code || r.id)}</td><td>${cell(
              r.description || r.title,
            )}</td><td>${cell(r.order ?? i + 1)}</td></tr>`,
        )
        .join("")}</tbody></table></div>`
    : "";

  const facilitiesHtml = facilities.length
    ? `<div class="table-wrap"><table><thead><tr><th>بانک</th><th>نوع</th><th>وضعیت</th><th>مبلغ اصلی</th><th>مانده</th><th>سررسید گذشته</th><th>نقش</th><th>تاریخ شروع</th><th>تاریخ پایان</th><th>هدف</th><th>وضعیت منفی</th></tr></thead><tbody>${facilities
        .map((f) => {
          const type = pick(f, "FacilityType", "type", "facilityType");
          const status = pick(f, "FacilityStatus", "status", "facilityStatus");
          const amount = pick(
            f,
            "FacilityAmountOrginal",
            "amountOrginal",
            "amountOriginal",
            "originalAmount",
            "amount",
          );
          const debt = pick(
            f,
            "FacilityDebtorTotalAmount",
            "debtorTotalAmount",
            "outstandingAmount",
            "debt",
          );
          const past = pick(
            f,
            "FacilityPastExpiredAmount",
            "pastExpiredAmount",
            "pastDueAmount",
            "overdue",
          );
          const start = pick(f, "FacilitySetDate", "setDate", "startDate");
          const end = pick(f, "FacilityEndDate", "endDate");
          return `<tr><td>${cell(f.bankName || f.bank)}</td><td>${cell(
            type,
          )}</td><td>${cell(status)}</td><td>${cell(amount)}</td><td>${cell(
            debt,
          )}</td><td>${cell(past)}</td><td>${cell(f.role)}</td><td>${cell(
            start,
          )}</td><td>${cell(end)}</td><td>${cell(
            f.purpose || f.goal,
          )}</td><td>${cell(f.negativeStatus || f.statusNegative)}</td></tr>`;
        })
        .join("")}</tbody></table></div>`
    : "<p>—</p>";

  const guaranteesHtml = guarantees.length
    ? `<div class="table-wrap"><table><thead><tr><th>بانک</th><th>نوع</th><th>وضعیت</th><th>مبلغ</th><th>مانده</th><th>سررسید گذشته</th><th>نقش</th><th>شروع</th><th>پایان</th></tr></thead><tbody>${guarantees
        .map(
          (g) =>
            `<tr><td>${cell(g.bankName || g.bank)}</td><td>${cell(
              pick(g, "FacilityType", "type"),
            )}</td><td>${cell(
              pick(g, "FacilityStatus", "status"),
            )}</td><td>${cell(
              pick(g, "FacilityAmountOrginal", "amountOrginal", "amount"),
            )}</td><td>${cell(
              pick(g, "FacilityDebtorTotalAmount", "debtorTotalAmount", "debt"),
            )}</td><td>${cell(
              pick(g, "FacilityPastExpiredAmount", "pastExpiredAmount"),
            )}</td><td>${cell(g.role)}</td><td>${cell(
              pick(g, "FacilitySetDate", "startDate", "setDate"),
            )}</td><td>${cell(
              pick(g, "FacilityEndDate", "endDate"),
            )}</td></tr>`,
        )
        .join("")}</tbody></table></div>`
    : "<p>—</p>";

  const bouncedActive =
    dishonored.hasActiveDishonored === true
      ? "بله"
      : dishonored.hasActiveDishonored === false
        ? "خیر"
        : pick(data, "hasBouncedCheque", "bouncedChequeActive") ?? "—";
  const bouncedCount =
    pick(dishonored, "dishonoredCount") ??
    pick(data, "bouncedChequeCount", "bouncedCount") ??
    "۰";

  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>گزارش اعتباری وام‌گرد</title>
  <style>
    @import url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css');
    * { box-sizing: border-box; }
    body { font-family: Vazirmatn, Tahoma, sans-serif; margin: 0; padding: 24px; color: #1a1a1a; background: #fff; line-height: 1.7; font-size: 12px; }
    .brand { background: #0f4ca8; color: #fff; padding: 18px 20px; border-radius: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; }
    .brand h1 { margin: 0; font-size: 22px; }
    .brand p { margin: 4px 0 0; opacity: .9; font-size: 12px; }
    .brand .site { font-weight: 700; }
    section { margin: 0 0 18px; page-break-inside: avoid; }
    h2 { margin: 0 0 8px; font-size: 14px; color: #0f4ca8; border-bottom: 2px solid #0f4ca8; padding-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; }
    table.kv th { width: 34%; text-align: right; background: #f3f6fb; font-weight: 700; }
    th, td { border: 1px solid #d8dee8; padding: 6px 8px; text-align: right; vertical-align: top; }
    thead th { background: #e8eef8; font-weight: 800; }
    .table-wrap { overflow-x: auto; }
    .signals { margin: 0; padding-right: 18px; }
    .signals li { margin-bottom: 6px; }
    .note { margin-top: 24px; font-size: 10px; color: #666; border-top: 1px solid #ddd; padding-top: 10px; }
    .actions { position: sticky; top: 0; z-index: 5; background: #fff; padding: 10px 0 14px; display: flex; gap: 8px; flex-wrap: wrap; }
    .actions button { font-family: inherit; font-weight: 800; background: #0f4ca8; color: #fff; border: 0; border-radius: 10px; padding: 10px 16px; cursor: pointer; }
    .actions button.secondary { background: #e8eef8; color: #0f4ca8; }
    @media print { .actions { display: none !important; } body { padding: 8mm; } .brand { border-radius: 0; } }
  </style>
</head>
<body>
  <div class="actions">
    <button onclick="window.print()">ذخیره / چاپ PDF</button>
    <button class="secondary" onclick="window.close()">بستن</button>
  </div>
  <header class="brand">
    <div>
      <h1>وام‌گرد</h1>
      <p>گزارش اعتباری بانکی · شخص حقیقی</p>
    </div>
    <div class="site">vamgard.org</div>
  </header>
  <section><h2>اطلاعات هویتی</h2><table class="kv">
    ${row("نام و نام خانوادگی", pick(user, "name", "fullName", "firstName"))}
    ${row("کد ملی", pick(user, "nationalCode", "nid"))}
    ${row("نام پدر", pick(user, "fatherName"))}
    ${row("تاریخ تولد", pick(user, "birthDate", "dateOfBirth"))}
    ${row("محل تولد", pick(user, "birthPlace", "placeOfBirth"))}
    ${row("جنسیت", pick(user, "gender"))}
    ${row("وضعیت تأهل", pick(user, "maritalStatus"))}
    ${row("تلفن همراه", pick(user, "mobile", "mobileNumber", "phone"))}
    ${row("نشانی", pick(user, "address", "postalAddress") || "نامشخص")}
  </table></section>
  <section><h2>امتیاز و مشخصات گزارش</h2><table class="kv">
    ${row("امتیاز اعتباری", pick(score, "score", "value"))}
    ${row("رتبه / ریسک", pick(score, "risk", "riskGrade", "grade"))}
    ${row("حد پایین خوش‌حسابی", pick(score, "minLimit", "lowerBound", "minGood"))}
    ${row("حد بالای خوش‌حسابی", pick(score, "maxLimit", "upperBound", "maxGood"))}
    ${row("سطح گزارش", levelFa)}
    ${row("تاریخ گزارش", pick(reportInfo, "reportDate") || pick(data, "reportDate", "createdAt", "date"))}
    ${row("شناسه گزارش", pick(reportInfo, "reportId") || pick(data, "reportId", "reportCode", "icsReportId"))}
    ${row("شناسه درخواست", assessmentId || pick(data, "requestId"))}
  </table></section>
  <section><h2>نشانه‌های مثبت</h2>${positiveHtml}</section>
  ${attentionHtml ? `<section><h2>موارد نیازمند توجه</h2>${attentionHtml}</section>` : ""}
  <section><h2>عوامل تشکیل‌دهنده امتیاز</h2>${factorsHtml}</section>
  ${reasonsHtml ? `<section><h2>کدهای توضیحی امتیاز</h2>${reasonsHtml}</section>` : ""}
  <section><h2>جزئیات تسهیلات</h2>${facilitiesHtml}</section>
  <section><h2>ضمانت‌ها</h2>${guaranteesHtml}</section>
  <section><h2>چک برگشتی</h2><table class="kv">
    ${row("چک برگشتی فعال", bouncedActive)}
    ${row("تعداد", bouncedCount)}
  </table></section>
  ${
    inquiriesSummary.length
      ? `<section><h2>خلاصه استعلام‌ها</h2><div class="table-wrap"><table><thead><tr><th>نوع سازمان</th><th>ماه اخیر</th><th>یک سال</th><th>وضعیت منفی شخص</th><th>وضعیت منفی قرارداد</th></tr></thead><tbody>${inquiriesSummary
          .map(
            (x) =>
              `<tr><td>${cell(
                x.organizationType || x.orgType || x.type,
              )}</td><td>${cell(
                x.lastMonthInquiryCount ?? x.lastMonth,
              )}</td><td>${cell(
                x.lastYearInquiryCount ?? x.lastYear,
              )}</td><td>${cell(
                x.personNegativeStatusCount ?? x.personNegative,
              )}</td><td>${cell(
                x.contractNegativeStatusCount ?? x.contractNegative,
              )}</td></tr>`,
          )
          .join("")}</tbody></table></div></section>`
      : ""
  }
  ${
    recentInquiries.length
      ? `<section><h2>استعلام‌های اخیر</h2><div class="table-wrap"><table><thead><tr><th>بانک</th><th>کد</th><th>تاریخ</th></tr></thead><tbody>${recentInquiries
          .map(
            (x) =>
              `<tr><td>${cell(x.bankName || x.bank)}</td><td>${cell(
                x.bankCode || x.code,
              )}</td><td>${cell(
                x.inquiryDate || x.date || x.at,
              )}</td></tr>`,
          )
          .join("")}</tbody></table></div></section>`
      : ""
  }
  ${
    taxes.length
      ? `<section><h2>مالیات</h2><div class="table-wrap"><table><thead><tr><th>سال</th><th>درآمد ابرازی</th><th>مالیات نهایی</th><th>جریمه</th><th>بدهی عملکرد</th><th>به‌موقع</th></tr></thead><tbody>${taxes
          .map(
            (t) =>
              `<tr><td>${cell(t.taxYear || t.year)}</td><td>${cell(
                t.declaredIncomeAmount ?? t.declaredIncome,
              )}</td><td>${cell(
                t.finalTaxAmount ?? t.finalTax,
              )}</td><td>${cell(
                t.penaltyAmount ?? t.penalty,
              )}</td><td>${cell(
                t.performanceTaxDebtAmount ?? t.debt,
              )}</td><td>${cell(
                t.isOnTime == null
                  ? t.onTime
                  : t.isOnTime
                    ? "بله"
                    : "خیر",
              )}</td></tr>`,
          )
          .join("")}</tbody></table></div></section>`
      : ""
  }
  ${
    histories.length
      ? `<section><h2>سوابق</h2><div class="table-wrap"><table><thead><tr><th>نوع</th><th>زیرنوع</th><th>سازمان</th><th>مقدار</th><th>تاریخ</th><th>توضیح</th></tr></thead><tbody>${histories
          .map(
            (h) =>
              `<tr><td>${cell(
                h.historyType || h.type,
              )}</td><td>${cell(
                h.historySubType || h.subType,
              )}</td><td>${cell(
                h.organizationName || h.org || h.bank,
              )}</td><td>${cell(h.value)}</td><td>${cell(
                h.historyDate || h.date,
              )}</td><td>${cell(h.description)}</td></tr>`,
          )
          .join("")}</tbody></table></div></section>`
      : ""
  }
  ${
    statuses.length
      ? `<section><h2>وضعیت‌های اعلام‌شده</h2><div class="table-wrap"><table><thead><tr><th>سازمان</th><th>نوع</th><th>وضعیت</th><th>تاریخ</th><th>شماره درخواست</th></tr></thead><tbody>${statuses
          .map(
            (s) =>
              `<tr><td>${cell(
                s.organizationName || s.org || s.bank,
              )}</td><td>${cell(
                s.organizationType || s.type,
              )}</td><td>${cell(s.status)}</td><td>${cell(
                s.statusDate || s.date,
              )}</td><td>${cell(
                s.facilityRequestNo || s.requestNo,
              )}</td></tr>`,
          )
          .join("")}</tbody></table></div></section>`
      : ""
  }
  <p class="note">
    این گزارش از داده JSON فینوتک ساخته شده و با سربرگ وام‌گرد ارائه می‌شود.
    مسئولیت تصمیم اعتباری با اعتباردهنده است. مبالغ جدول‌ها به ریال است مگر خلاف آن ذکر شده باشد.
  </p>
</body>
</html>`;
}

/**
 * Open VamGard credit HTML report for print→PDF.
 * Do not use blob: + window.open (omnibox/Google search risk).
 * Do not use noopener — needed for document.write access.
 */
export function openCreditReportPdf(raw: unknown) {
  const html = buildCreditReportHtml(raw);
  const win = window.open("", "_blank");
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    try {
      win.focus();
    } catch {
      /* ignore */
    }
    return;
  }

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `vamgard-credit-report-${Date.now()}.html`;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
