import type { Metadata } from "next";

export const metadata: Metadata = { title: "Method · SafeHours" };

function Eq({ children }: { children: React.ReactNode }) {
  return <p className="my-3 overflow-x-auto border border-line bg-paper px-4 py-3 font-mono text-sm">{children}</p>;
}

export default function Method() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 leading-relaxed">
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">The model behind SafeHours</h1>

      <h2 className="mt-10 text-xl font-semibold">1. Weather</h2>
      <p className="mt-2">
        Hourly 2 m air temperature, relative humidity, global horizontal irradiance and 2 m wind speed come from NASA POWER (local standard time),
        for eight documented heat waves or any point and dates through the app&apos;s proxy. NASA POWER is gridded, so peaks are a little lower than at
        individual weather stations.
      </p>

      <h2 className="mt-10 text-xl font-semibold">2. A two-node (2R2C) thermal network</h2>
      <p className="mt-2">The home is two heat capacities: indoor air with furnishings (Cₐ) and the building&apos;s thermal mass (Cₘ).</p>
      <Eq>Cₐ dTₐ/dt = UA_wall (Tₒ − Tₐ) + UA_roof (T_roof − Tₐ) + ρc_p V·ACH/3600 (Tₒ − Tₐ) + H_m (Tₘ − Tₐ) + 0.3 Q_sun + Q_int</Eq>
      <Eq>Cₘ dTₘ/dt = H_m (Tₐ − Tₘ) + 0.7 Q_sun</Eq>
      <ul className="mt-3 list-disc space-y-2 pl-6">
        <li><strong>Roof:</strong> sol-air temperature T_sa = Tₒ + α·G/hₒ − 3.9 K, with hₒ = 5.7 + 3.8·wind. A ventilated attic passes 30% of the roof deck&apos;s excess over outdoor air to the ceiling; flat roofs pass all of it.</li>
        <li><strong>Windows:</strong> Q_sun = A_win · SHGC · 0.15 · G (orientation, overhangs and curtains averaged), 30% to the air and 70% to the mass.</li>
        <li><strong>Air leakage</strong> at the home&apos;s infiltration rate; <strong>night ventilation</strong> adds air changes when it is cooler outside between 8 pm and 7 am.</li>
        <li><strong>Humidity:</strong> indoor moisture is tracked as a humidity ratio exchanged with outdoor air by leakage, plus occupant moisture.</li>
        <li><strong>Power on:</strong> the air conditioner holds the setpoint (its hourly load is recorded and used to size the cool-room battery).</li>
      </ul>
      <p className="mt-3">Integration is explicit Euler with 1-minute steps; weather is interpolated linearly between hours.</p>

      <h2 className="mt-10 text-xl font-semibold">3. Health metric</h2>
      <p className="mt-2">
        Indoor heat index uses the NOAA/NWS Rothfusz regression with the NWS low- and high-humidity adjustments and the simple Steadman-consistent
        formula below 80°F. Categories follow NWS: Caution 80°F, Extreme caution 90°F, Danger 103°F, Extreme danger 125°F. &quot;Safe hours&quot; is the
        time from the power cut until the indoor heat index first reaches Danger. Heat index was designed for shade with a light breeze, and
        older adults, infants and people with chronic illness can be harmed below these thresholds, so the result is a comparison, not a guarantee. For homes with such occupants the simulator can count safe hours to Extreme caution (90°F) instead, a more cautious cut-off chosen for planning, not a clinical threshold.
      </p>

      <h2 className="mt-10 text-xl font-semibold">4. Upgrades and the cool room</h2>
      <p className="mt-2">
        Cool roof: absorptance 0.25. Attic insulation: ceiling U = 0.15 W/m²K. Shading: SHGC halved. Night ventilation: +5 ACH when cooler outside.
        Cool room: one room&apos;s share of the whole-house cooling load (by floor area), divided by an AC coefficient of performance of 2.8, drawn
        hour by hour from the battery.
      </p>
      <p className="mt-2">
        The plan card reads these results back in plain words: the clock time of the first outage hour at or above the chosen threshold
        (weather times are local standard time), the single upgrade with the most safe hours (ties broken by the lower peak), a warning when
        all passive measures together still reach the threshold, and whether the battery covers the whole outage. It also lists each stretch of the outage when the indoor heat index is at or above the threshold, from its first hour to the hour after its last, and the printed plan carries the same lines.
      </p>

      <h2 className="mt-10 text-xl font-semibold">5. Verification</h2>
      <ul className="mt-3 list-disc space-y-1.5 pl-6">
        <li>Heat index reproduces NWS chart values (for example 90°F at 60% RH gives 100°F, and 96°F at 50% gives 108°F).</li>
        <li>With constant weather the model converges to the analytical steady-state energy balance, and relaxes monotonically without gains.</li>
        <li>The air conditioner holds the setpoint exactly and records a positive load under solar gain.</li>
        <li>On Phoenix July 2023, a newer home lasts longer than an older one, every passive upgrade lowers the peak, and combining them helps most.</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold">6. Limits</h2>
      <ul className="mt-3 list-disc space-y-1.5 pl-6">
        <li>One zone: upstairs rooms and top floors can be hotter than the average.</li>
        <li>Archetype values are illustrative magnitudes, not measurements. The model hasn&apos;t been calibrated against measured indoor temperatures, which would be the next step.</li>
        <li>No occupant behaviour beyond night ventilation, no fans, and no shading from trees or neighbouring buildings.</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold">References</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-6 text-sm">
        <li>Stone B, Mallen E, Rajput M, et al. Compound climate and infrastructure events: how electrical grid failure alters heat wave risk. <i>Environ Sci Technol</i> 2021. <a className="text-brand underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9882910">PMC9882910</a></li>
        <li>Stone B, Gronlund CJ, Mallen E, et al. How blackouts during heat waves amplify mortality and morbidity risk. <i>Environ Sci Technol</i> 2023. <a className="text-brand underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10249403">PMC10249403</a></li>
        <li>NOAA/NWS Weather Prediction Center. The heat index equation. <a className="text-brand underline" href="https://www.wpc.ncep.noaa.gov/html/heatindex_equation.shtml">wpc.ncep.noaa.gov</a></li>
        <li>NASA Prediction Of Worldwide Energy Resources (POWER) hourly API. <a className="text-brand underline" href="https://power.larc.nasa.gov/">power.larc.nasa.gov</a></li>
      </ol>
    </article>
  );
}
