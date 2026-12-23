"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Simulator } from "./Simulator";

function Inner() {
  const value = useSearchParams().get("event") ?? undefined;
  return <Simulator initialEvent={value} />;
}

/** Simulator, starting from the ?event= value in the URL when there is one. */
export function SimulatorFromUrl() {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <Inner />
    </Suspense>
  );
}
