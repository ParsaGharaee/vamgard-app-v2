const CONSENT_TEXT =
  "«اینجانب [نام و نام خانوادگی] فرزند [نام پدر] با کد ملی [کد ملی] به عنوان مدیرعامل شرکت [نام شرکت] / مدیر کسب و کار [نام کسب و کار] با حوزه فعالیت اقتصادی [حوزه فعالیت] ضمن پذیرش قوانین وامگرد و تاکید بر استفاده از سرویس‌های آن صرفاً برای سازمان و کسب‌وکار خود و تاکید بر حفظ محرمانگی اطلاعات و عدم انتشار و اشتراک‌گذاری با هیچ شخص ثالث حتی خود شخص صاحب کد ملی یا شناسه ملی، درخواست دسترسی استفاده از خدمات وامگرد را دارم.»";

/** متن تعهد؛ کلمات داخل [ ] رنگی نشان داده می‌شوند */
export function ConsentText({ className = "" }: { className?: string }) {
  return (
    <p className={`text-justify text-[12.5px] leading-8 text-ink ${className}`}>
      {CONSENT_TEXT.split(/(\[[^\]]+\])/g).map((part, i) =>
        part.startsWith("[") ? (
          <span
            key={i}
            className="mx-0.5 rounded-md bg-accent/15 px-1.5 py-0.5 font-bold text-accent"
          >
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </p>
  );
}
