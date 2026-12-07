"use client";

import { useEffect } from "react";
import { AuthGate } from "./AuthGate";
import { ensureServicePricesLoaded } from "@/src/lib/servicePricing";
import { scrubClientNidFromSession } from "@/src/lib/profileIdentity";

export function AppProviders({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    scrubClientNidFromSession();
    void ensureServicePricesLoaded();
  }, []);

  return <AuthGate>{children}</AuthGate>;
}
