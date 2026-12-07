"use client";

import { useCallback, useEffect, useState } from "react";
import type { DB } from "./analysis";
import { SEED_DB } from "./mock-data";

const KEY = "wamgard-analysis-v1";

/**
 * هوک ذخیره‌سازی ساده روی localStorage.
 * ⚠️ این فقط برای شروع سریع است. در نسخه‌ی واقعی توابع `update` را به
 * فراخوانی API (مثلا POST /api/analyses) تبدیل کنید و داده را از سرور بخوانید.
 */
export function useDB() {
  const [db, setDb] = useState<DB>(SEED_DB);
  // تا قبل از خواندن localStorage چیزی نمایش نمی‌دهیم تا ناهمخوانی SSR پیش نیاید
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setDb(JSON.parse(raw) as DB);
    } catch {
      /* اگر داده خراب بود، با داده‌ی نمونه ادامه می‌دهیم */
    }
    setReady(true);
  }, []);

  /** به‌روزرسانی غیرمستقیم: تابعی که DB قبلی را می‌گیرد و DB جدید برمی‌گرداند */
  const update = useCallback((fn: (prev: DB) => DB) => {
    setDb((prev) => {
      const next = fn(prev);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* پر بودن حافظه یا حالت خصوصی مرورگر */
      }
      return next;
    });
  }, []);

  /** بازگرداندن داده‌ی نمونه (برای تست) */
  const reset = useCallback(() => update(() => SEED_DB), [update]);

  return { db, ready, update, reset };
}
