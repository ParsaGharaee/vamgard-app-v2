// app/ehraz/page.tsx
import { EhrazScreen } from "@/src/components/ehraz/EhrazScreen";
import { Suspense } from "react";

export default function Page() {
  return (
    <Suspense>
      <EhrazScreen />
    </Suspense>
  );
}
