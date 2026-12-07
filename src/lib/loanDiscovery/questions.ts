export type DiscoveryOption = { value: string; label: string; hint?: string };

export type DiscoveryStep = {
  id: string;
  field: string;
  title: string;
  hint?: string;
  mode: "single" | "multi";
  /** Auto-advance after picking one option (single only). */
  autoNext?: boolean;
  options: DiscoveryOption[];
};

/** Mirrors https://vamgard.org/kashf-vam (12 questions: 9 single + 3 multi). */
export const DISCOVERY_STEPS: DiscoveryStep[] = [
  {
    id: "amount",
    field: "amountBucket",
    title: "تقریباً چقدر وام نیاز دارید؟",
    hint: "اگر عدد دقیقش را نمی‌دانید، حدود مبلغی که کارتان را راه می‌اندازد انتخاب کنید.",
    mode: "single",
    autoNext: true,
    options: [
      { value: "under_100", label: "زیر ۱۰۰ میلیون تومان" },
      { value: "100_300", label: "۱۰۰ تا ۳۰۰ میلیون تومان" },
      { value: "300_500", label: "۳۰۰ تا ۵۰۰ میلیون تومان" },
      { value: "500_800", label: "۵۰۰ تا ۸۰۰ میلیون تومان" },
      { value: "over_1000", label: "بالای ۱ میلیارد تومان" },
    ],
  },
  {
    id: "turnover",
    field: "turnover",
    title: "توی حساب بانکی خودتون چقدر پول جابه‌جا می‌شه؟ (گردش حساب)",
    hint: "منظور از گردش حساب این است که در حساب به نام خودتان مرتب پول واریز و برداشت شود.",
    mode: "single",
    autoNext: true,
    options: [
      {
        value: "regular",
        label: "حسابم فعاله و مرتب پول میاد و می‌ره",
        hint: "در ۳ ماه گذشته زیاد واریز و برداشت یا خرید کارتی داشتم.",
      },
      {
        value: "low_or_future",
        label: "حساب دارم ولی کم توش پول جابه‌جا می‌شه",
        hint: "اما اگر لازم باشد از این به بعد توش پول واریز و برداشت می‌کنم.",
      },
      {
        value: "none",
        label: "امکان درست‌کردن گردش حساب ندارم",
        hint: "وام‌هایی می‌خواهم که کاری به واریز و برداشت‌های قبلی نداشته باشد.",
      },
    ],
  },
  {
    id: "deposit",
    field: "depositAmount",
    title: "چقدر پول می‌تونید برای مدتی توی حسابتون بخوابونید؟",
    hint: "بعضی بانک‌ها به ماندهٔ حساب برای دادن وام نگاه می‌کنند.",
    mode: "single",
    autoNext: true,
    options: [
      { value: "0", label: "هیچ پولی نمی‌تونم توی حساب نگه دارم" },
      { value: "under_20", label: "کمتر از ۲۰ میلیون تومان" },
      { value: "20_50", label: "۲۰ تا ۵۰ میلیون تومان" },
      { value: "50_100", label: "۵۰ تا ۱۰۰ میلیون تومان" },
      { value: "100_200", label: "۱۰۰ تا ۲۰۰ میلیون تومان" },
      { value: "200_500", label: "۲۰۰ تا ۵۰۰ میلیون تومان" },
      { value: "over_500", label: "بیشتر از ۵۰۰ میلیون تومان" },
    ],
  },
  {
    id: "blocking",
    field: "blocking",
    title: "اگه بانک بخواد بخشی از پولتون رو برای مدتی قفل (مسدود) کنه، مشکلی ندارید؟",
    mode: "single",
    autoNext: true,
    options: [
      {
        value: "yes",
        label: "بله، مشکلی ندارم",
        hint: "اگر شرایط وام خوب باشد می‌توانم پول را در حساب نگه دارم.",
      },
      {
        value: "short_term",
        label: "فقط برای مدت کوتاه",
        hint: "نهایتاً تا ۳ ماه می‌توانم به پولم دست نزنم.",
      },
      {
        value: "no",
        label: "خیر، پولم رو لازم دارم",
        hint: "وام‌هایی می‌خواهم که لازم نباشد پول قفل کنم.",
      },
    ],
  },
  {
    id: "marital",
    field: "marital",
    title: "وضعیت تأهل شما چیه؟",
    mode: "single",
    autoNext: true,
    options: [
      { value: "single", label: "مجرد" },
      { value: "married", label: "متأهل" },
      { value: "divorced", label: "جدا شده (مطلقه)" },
      { value: "widowed", label: "همسر فوت‌شده" },
    ],
  },
  {
    id: "children",
    field: "children",
    title: "چند تا فرزند دارید؟",
    mode: "single",
    autoNext: true,
    options: [
      { value: "0", label: "بدون فرزند" },
      { value: "1", label: "یک فرزند" },
      { value: "2", label: "دو فرزند" },
      { value: "3", label: "سه فرزند" },
      { value: "4plus", label: "۴ فرزند یا بیشتر" },
    ],
  },
  {
    id: "head",
    field: "headOfHousehold",
    title: "آیا سرپرست خانوار هستید؟",
    hint: "یعنی هزینه اصلی خانه با شماست یا مستقل زندگی می‌کنید.",
    mode: "single",
    autoNext: true,
    options: [
      { value: "yes", label: "بله، هستم" },
      { value: "no", label: "خیر" },
    ],
  },
  {
    id: "region",
    field: "region",
    title: "کجا زندگی می‌کنید؟",
    mode: "single",
    autoNext: true,
    options: [
      { value: "city", label: "شهر" },
      { value: "village", label: "روستا" },
      { value: "nomad", label: "منطقه عشایری" },
    ],
  },
  {
    id: "housing",
    field: "housingStatus",
    title: "الان وضعیت خونه‌تون چطوره؟",
    mode: "single",
    autoNext: true,
    options: [
      { value: "owner", label: "مالک هستم (خونه به نام خودم دارم)" },
      { value: "tenant", label: "مستأجرم (خونه اجاره کردم)" },
      { value: "family", label: "پیش خانواده زندگی می‌کنم" },
      { value: "none", label: "خونه ندارم (فاقد مسکن)" },
    ],
  },
  {
    id: "purpose",
    field: "purposes",
    title: "این وام رو برای چه کاری می‌خواید؟",
    hint: "می‌توانید چند گزینه را با هم انتخاب کنید و بعد «مرحله بعد» را بزنید.",
    mode: "multi",
    options: [
      { value: "cash", label: "وام نقدی (پول آزاد برای هر کاری)" },
      { value: "house_buy", label: "خرید خانه" },
      { value: "house_deposit", label: "پول پیش (رهن / ودیعه) اجاره خانه" },
      { value: "house_repair", label: "تعمیر و بازسازی خانه (جعاله)" },
      { value: "business", label: "راه‌اندازی یا توسعه کسب‌وکار" },
      { value: "marriage_family", label: "ازدواج و فرزندآوری" },
      { value: "car", label: "خرید خودرو" },
      { value: "goods", label: "خرید قسطی کالا (لوازم خانگی و...)" },
    ],
  },
  {
    id: "job",
    field: "jobSocialTags",
    title: "شغل یا وضعیت شما جزو کدوم یکی از این دسته‌هاست؟",
    hint: "اگر شامل چند مورد می‌شوید همه را انتخاب کنید.",
    mode: "multi",
    options: [
      { value: "gov_employee", label: "کارمند دولت، سازمان‌ها یا بانک" },
      { value: "retiree", label: "بازنشسته یا مستمری‌بگیر" },
      { value: "teacher", label: "معلم و فرهنگی (آموزش و پرورش)" },
      { value: "medical", label: "پزشک و کادر درمان" },
      { value: "veteran", label: "ایثارگر یا خانواده شهدا" },
      { value: "support_orgs", label: "تحت پوشش کمیته امداد یا بهزیستی" },
      { value: "none", label: "شغل آزاد، خانه‌دار، دانشجو یا هیچ‌کدام" },
    ],
  },
  {
    id: "guarantees",
    field: "guarantees",
    title: "چه ضمانتی می‌تونید به بانک بدید؟",
    hint: "هر کدام را دارید انتخاب کنید.",
    mode: "multi",
    options: [
      { value: "cheque_sayadi", label: "چک صیادی بنفش (ثبت در سامانه)" },
      { value: "safteh", label: "سفته (کاغذی یا اینترنتی)" },
      { value: "official_guarantor", label: "ضامن کارمند یا بازنشسته (با فیش حقوقی)" },
      { value: "business_guarantor", label: "ضامن کاسب (دارای جواز کسب)" },
      { value: "property_deed", label: "سند ملک یا خانه (آزاد و بدون بدهی)" },
      { value: "gold_coin", label: "طلا و سکه (جهت امانت نزد بانک)" },
      { value: "dont_know", label: "نمی‌دونم چه ضمانتی می‌تونم بدم" },
      { value: "none", label: "هیچ ضمانتی ندارم" },
    ],
  },
];

export type DiscoveryAnswers = {
  amountBucket: string;
  turnover: string;
  depositAmount: string;
  blocking: string;
  marital: string;
  children: string;
  headOfHousehold: string;
  region: string;
  housingStatus: string;
  purposes: string[];
  jobSocialTags: string[];
  guarantees: string[];
};

export const EMPTY_ANSWERS: DiscoveryAnswers = {
  amountBucket: "",
  turnover: "",
  depositAmount: "",
  blocking: "",
  marital: "",
  children: "",
  headOfHousehold: "",
  region: "",
  housingStatus: "",
  purposes: [],
  jobSocialTags: [],
  guarantees: [],
};

export function labelFor(field: string, value: string): string {
  const step = DISCOVERY_STEPS.find((s) => s.field === field);
  return step?.options.find((o) => o.value === value)?.label || value;
}
