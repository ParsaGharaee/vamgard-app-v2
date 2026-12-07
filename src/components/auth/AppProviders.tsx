"use client";

import { useEffect } from "react";
import { AuthGate } from "./AuthGate";
import { ensureServicePricesLoaded } from "@/src/lib/servicePricing";

export function AppProviders({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    void ensureServicePricesLoaded();
  }, []);

  return <AuthGate>{children}</AuthGate>;
}
