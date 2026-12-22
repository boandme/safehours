import type { Metadata } from "next";
import { Simulator } from "@/components/Simulator";

export const metadata: Metadata = { title: "Simulate · SafeHours" };

export default async function SimPage({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const { event } = await searchParams;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Heat wave + blackout simulator</h1>
      <p className="mt-2 max-w-3xl text-muted">
        Real hourly weather from a documented heat wave, a home you can edit, and a power cut you can move. The air conditioner holds 25°C
        (77°F) until the power fails; after that the house heats up on its own.
      </p>
      <div className="mt-6"><Simulator initialEvent={event} /></div>
    </div>
  );
}
