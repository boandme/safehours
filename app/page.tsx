import Link from "next/link";
import { HeroDemo } from "@/components/HeroDemo";

const EVIDENCE = [
  ["+60%", "Rise in major US blackout events (at least 1 hour, 50,000+ customers) over the most recent five-year reporting period", "Stone et al., Environ Sci Technol 2021"],
  ["68 to 100%", "Residents of Atlanta, Detroit and Phoenix exposed to a higher risk of heat exhaustion or heat stroke in a simulated heat wave plus blackout", "Stone et al., Environ Sci Technol 2021"],
  ["More than 2x", "Estimated heat-related deaths when a multiday blackout coincides with a heat wave, in all three cities studied", "Stone et al., Environ Sci Technol 2023"],
];

export default function Home() {
  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-12 lg:grid-cols-[5fr_7fr] lg:py-14">
          <div>
            <h1 className="text-4xl leading-tight sm:text-5xl">When the power fails in a heat wave, how long is a home safe?</h1>
            <p className="mt-6 max-w-xl text-lg">
              For people without backup power, the family members who check on them, and the housing and resilience planners who decide
              which homes to fix first.
            </p>
            <p className="mt-4 max-w-xl text-muted">
              SafeHours runs a building model on real hourly weather from documented heat waves. It tells you when the indoor heat index
              reaches Danger after the air conditioning stops, which hours will be worst, and which upgrade buys the most time. Then it
              prints a one-page plan.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Link href="/simulate" className="btn btn-primary !px-6 text-lg">Make a heat outage plan</Link>
              <Link href="/compare" className="link font-semibold">Which housing types fail first</Link>
            </div>
          </div>
          <HeroDemo />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12" aria-labelledby="why-h">
        <div className="grid gap-8 lg:grid-cols-[5fr_7fr]">
          <div>
            <h2 id="why-h" className="text-3xl">Blackouts during heat waves are becoming more common</h2>
            <p className="mt-4 text-muted">
              Air conditioning is what keeps many homes safe in a heat wave. When the grid fails at the same time, the danger moves indoors,
              and it reaches the oldest and least insulated homes first.
            </p>
          </div>
          <table className="w-full border-y-4 border-ink text-left">
            <caption className="sr-only">Evidence on heat waves and blackouts</caption>
            <tbody>
              {EVIDENCE.map(([n, what, src]) => (
                <tr key={n} className="border-b border-line last:border-0">
                  <th scope="row" className="w-40 py-4 pr-4 align-top text-2xl font-extrabold tabular text-heat sm:w-48 sm:text-3xl">{n}</th>
                  <td className="py-4 align-top">
                    {what}
                    <span className="mt-1 block text-sm text-muted">{src}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="border-y border-line bg-paper" aria-labelledby="who-h">
        <div className="mx-auto max-w-7xl px-4 py-12">
          <h2 id="who-h" className="text-3xl">What you get</h2>
          <div className="mt-6 grid gap-10 md:grid-cols-2">
            <div className="sheet">
              <h3 className="text-xl">If you live there, or check on someone who does</h3>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>The time to be somewhere cool, with a stricter setting for older adults, infants and anyone medically vulnerable.</li>
                <li>The dangerous hours as clock times, so visits and trips to a cooling center can be planned around them.</li>
                <li>A printable plan with space for your nearest cooling center and who checks on you.</li>
              </ul>
              <Link href="/simulate" className="link mt-4 inline-block font-semibold">Open the simulator</Link>
            </div>
            <div className="sheet">
              <h3 className="text-xl">If you plan for a city or a housing portfolio</h3>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>Four housing types across eight documented heat waves in one table: which homes fail within a day.</li>
                <li>Cool roofs, attic insulation, shading and night ventilation ranked by safe hours gained.</li>
                <li>Battery sizing for one cool room, and every physical parameter open to edit.</li>
              </ul>
              <Link href="/compare" className="link mt-4 inline-block font-semibold">Compare housing types</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
