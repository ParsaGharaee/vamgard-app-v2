"use client";

import { useEffect, useState } from "react";
import {
  ensureServicePricesLoaded,
  getServicePriceToman,
  subscribeServicePrices,
} from "@/src/lib/servicePricing";

/** Live price from vamgard.org gateway CMS (with local fallback). */
export function useLiveServicePrice(serviceKey: string): number {
  const [price, setPrice] = useState(() => getServicePriceToman(serviceKey));

  useEffect(() => {
    let cancelled = false;
    const sync = () => {
      if (!cancelled) setPrice(getServicePriceToman(serviceKey));
    };
    sync();
    const unsub = subscribeServicePrices(sync);
    void ensureServicePricesLoaded().then(sync);
    return () => {
      cancelled = true;
      unsub();
    };
  }, [serviceKey]);

  return price;
}
