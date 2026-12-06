# تغییرات InquiryScreen.tsx

## ۱) importها
```tsx
import { useRouter } from "next/navigation";
import { LoginSheet } from "@/src/components/.../LoginSheet"; // مسیر خودتان
import { loadSession } from "@/src/lib/session";
import { saveVerifyItems } from "@/src/lib/verifyApi";
```

## ۲) داخل کامپوننت InquiryScreen (کنار بقیه‌ی stateها)
```tsx
const router = useRouter();
const [loginOpen, setLoginOpen] = useState(false);

const handleContinue = () => {
  lastSelected = selected;

  // لاگین نیست → شیت لاگین؛ بعد از موفقیت همین‌جا می‌ماند
  if (!loadSession().loggedIn) {
    setLoginOpen(true);
    return;
  }

  saveVerifyItems(selected);
  onContinue?.(selected); // اختیاری
  router.push("/verify");
};
```

## ۳) دکمه‌ی ادامه
```tsx
<button
  type="button"
  disabled={chosen.length === 0}
  onClick={handleContinue}
  ...
```

## ۴) پایین JSX، کنار PhoneRequiredModal
```tsx
<LoginSheet open={loginOpen} onClose={() => setLoginOpen(false)} />
```

## ۵) هاید اسکرول‌بار در لیست مودال شماره تماس
```tsx
<ul className="scrollbar-hide relative mt-5 max-h-52 space-y-2 overflow-y-auto text-right">
```
