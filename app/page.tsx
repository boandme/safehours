import Link from "next/link";
import { HeroDemo } from "@/components/HeroDemo";

export default function Home() {
  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 lg:grid-cols-2 lg:items-center lg:py-16">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand">Grid resilience meets public health</p>
            <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              When the power fails in a heat wave, <span className="text-brand">how long is a home safe?</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              SafeHours runs a building thermal model on real hourly weather from documented heat waves. It shows how fast a home heats up
              once the air conditioning stops, when the indoor heat index reaches Danger, and which upgrades buy the most safe hours.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/simulate" className="btn btn-primary !px-5 !py-3 text-base">Simulate a home</Link>
              <Link href="/compare" className="btn btn-ghost !px-5 !py-3 text-base">Compare housing types</Link>
            </div>
          </div>
          <HeroDemo />
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-12">
        <h2 className="text-2xl font-semibold tracking-tight">Why this matters</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          <figure className="card p-5">
            <p className="text-4xl font-semibold text-brand tabular">+60%</p>
            <figcaption className="mt-2 text-sm text-muted">rise in major US blackout events (at least 1 hour, 50,000+ customers) over the most recent five-year reporting period.<span className="mt-1 block text-xs">Stone et al., Environ Sci Technol 2021</span></figcaption>
          </figure>
          <figure className="card p-5">
            <p className="text-4xl font-semibold text-brand tabular">68–100%</p>
            <figcaption className="mt-2 text-sm text-muted">of residents of Atlanta, Detroit and Phoenix exposed to elevated risk of heat exhaustion or heat stroke in a simulated heat wave plus blackout.<span className="mt-1 block text-xs">Stone et al., Environ Sci Technol 2021</span></figcaption>
          </figure>
          <figure className="card p-5">
            <p className="text-4xl font-semibold text-brand tabular">&gt;2×</p>
            <figcaption className="mt-2 text-sm text-muted">estimated heat-related mortality when a multiday blackout coincides with a heat wave, in all three cities studied.<span className="mt-1 block text-xs">Stone et al., Environ Sci Technol 2023</span></figcaption>
          </figure>
        </div>
      </section>
      <section className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-3">
          {[
            ["Real heat waves", "Hourly temperature, humidity, sunshine and wind from NASA POWER for eight documented US heat waves, or any location and dates you choose."],
            ["Transparent physics", "A two-node thermal network: envelope conduction, sun on the roof and through windows, air leakage, night ventilation and thermal mass. Every parameter is editable."],
            ["Decisions, not just numbers", "Upgrades ranked by safe hours gained, a battery sized for a cool room, and a city-wide table showing which housing types fail first."],
          ].map(([t, d]) => (
            <div key={t}>
              <h3 className="text-lg font-semibold">{t}</h3>
              <p className="mt-2 text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
