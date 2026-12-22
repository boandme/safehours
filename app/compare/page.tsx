import type { Metadata } from "next";
import { CompareTable } from "@/components/CompareTable";

export const metadata: Metadata = { title: "Compare homes · SafeHours" };

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Which homes need help first?</h1>
      <p className="mt-2 max-w-3xl text-muted">
        Safe hours before the indoor heat index reaches Danger, when the power fails at midnight on the second day of each heat wave and stays
        off for three days. Each cell shows the home as built → with all passive measures (cool roof, attic insulation, shading and night
        ventilation). Red is under a day.
      </p>
      <div className="mt-6"><CompareTable /></div>
      <p className="mt-4 text-sm text-muted">
        For resilience planners: the rows show where blackout heat is most dangerous, and the columns show which housing types to target with
        cool roofs, backup-powered cooling centres or wellness checks.
      </p>
    </div>
  );
}
