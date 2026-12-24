# Project name
SafeHours

# Tagline
When the power fails in a heat wave, how long does a home stay safe? A building-physics simulator on real heat-wave weather that ranks the upgrades that buy the most safe hours.

# About the project

## Inspiration
Air conditioning works like life support during extreme heat, and it fails when the grid does. Stone et al. (Environmental Science & Technology, 2021) report that major US blackouts (at least an hour, 50,000+ customers) rose by more than 60% over the most recent five-year reporting period. Their simulations of a heat wave plus a blackout in Atlanta, Detroit and Phoenix put 68–100% of residents at elevated risk of heat exhaustion or heat stroke. A 2023 follow-up found that a multiday blackout during a heat wave more than doubles estimated heat-related mortality in all three cities, and recommended grid resilience, tree canopy and high-albedo roofs.

Those results come from research-grade climate and building-energy models. I wanted something a resident, a landlord, a housing authority or a city resilience planner could actually use to ask: *for this kind of home, in this heat wave, how many hours until it becomes dangerous inside, and which upgrade helps most?*

## What it does
- **Simulator.** Pick one of eight documented US heat waves (real hourly NASA POWER weather), or fetch any location and dates. Pick a home type, or edit its physics. Then move the power cut and its length. The air conditioner holds 77°F until the power fails; then the house floats. You get:
  - **safe hours**: time until the indoor heat index first reaches the NWS "Danger" level (103°F),
  - the hottest indoor temperature and heat index,
  - hours in each NWS heat-index category,
  - an hour-by-hour chart of indoor air, indoor heat index and outdoor air.
- **What this means for this outage.** The numbers become a short plan: the clock time to be somewhere cool by (for the 1960s house in Houston's July 2024 weather with the power out from midnight: Tue, Jul 9, 2 PM local standard time), the biggest single fix and what it buys, a warning when even every passive upgrade together is not enough, and whether the chosen battery covers the whole outage.
- **Who lives here?** For an older adult, an infant or someone medically vulnerable, safe hours can be counted to the more cautious Extreme caution level (90°F) instead.
- **Upgrades ranked.** The same outage is re-run with a cool roof, attic insulation, window shading, night ventilation and all of them together, ranked by safe hours gained. For example, a 1960s house in Houston's July 2024 weather reaches Danger 15 hours after the power fails, and a cool roof alone keeps it out of Danger for the whole 72-hour outage.
- **Battery-powered cool room.** Pick a battery size and see how many hours it can run a small AC in one room, and how many kWh the whole outage would need.
- **Compare homes.** A city-planner table that runs every home type through every heat wave (64 simulations), as built and with all passive measures. Older manufactured homes and top-floor apartments stand out as the ones to reach first.

## Methodology
- **Weather:** NASA POWER hourly 2 m temperature, relative humidity, global horizontal irradiance and 2 m wind (local standard time), bundled for Phoenix 2023, Houston 2024, Portland 2021, Austin 2023, Atlanta 2019, Detroit 2024, New York 2006 and Las Vegas 2024. The app can fetch NASA POWER for any point and up to 14 days, and needs no key.
- **Building model:** a two-node 2R2C thermal network (indoor air with furnishings, and building mass), integrated with 1-minute explicit-Euler steps:
  - conduction through walls and windows (UA),
  - the roof through a sol-air temperature (Tₒ + αG/hₒ − 3.9 K, with a wind-dependent hₒ), passed partly through a ventilated attic or fully through a flat roof,
  - solar gain through glazing split between air and mass,
  - infiltration and optional night ventilation,
  - internal gains and moisture exchange, so indoor humidity, and therefore heat index, is physical.
- **Health metric:** the NOAA/NWS Rothfusz heat-index regression with the NWS low- and high-humidity adjustments and the simple formula below 80°F, mapped to NWS categories.
- **Cool room:** one room's share of the whole-house cooling load hour by hour, divided by an AC coefficient of performance of 2.8, drawn from the battery.

## How we built it
I built it as a Next.js (App Router, TypeScript) app with Tailwind CSS, with API route handlers for `/api/simulate`, `/api/compare` (the 64-run table) and `/api/weather` (NASA POWER). The live site is a static build on GitHub Pages that runs them in the browser. The thermal model, heat index, psychrometrics and battery sizing are custom TypeScript, and the charts are custom SVG. A Python script rebuilds the bundled weather from NASA POWER. There are 17 automated tests (Vitest):
- the heat index reproduces NWS chart values (90°F/60% → 100°F, 96°F/50% → 108°F, 100°F/40% → 109°F, 86°F/90% → 105°F);
- the model converges to the analytical steady-state energy balance and relaxes monotonically without gains;
- the AC holds the setpoint exactly while recording a cooling load;
- on Phoenix 2023, a newer home outlasts an older one, every passive upgrade lowers the peak, and combining them helps most;
- battery sizing scales correctly, untrusted inputs are clamped, and NASA POWER's −999 missing values are dropped.
- the outage plan picks the right deadline hour and the best single upgrade, and says when passive measures are not enough.

## Challenges we ran into
- **A model that was too hot.** My first version put a 1960s house in Portland at 140°F indoors, 15°C above the outdoor peak. The culprit was treating the ceiling as if it were the sun-baked roof deck. Adding a ventilated-attic factor and a realistic window solar factor (orientation, overhangs and curtains averaged) brought peaks to roughly the outdoor peak for ordinary houses. Light, flat-roofed manufactured homes still run hotter than outdoors, as they should.
- **Humidity matters.** Heat index depends on indoor humidity, so I track the indoor humidity ratio as it exchanges with outdoor air instead of assuming outdoor RH. Houston's humid heat reaches Danger at lower temperatures than Phoenix's dry heat.
- **Missing data.** NASA POWER marks gaps with −999, and my first parser clamped them to zero irradiance before checking. A test caught it.
- **Keeping it honest.** Heat index isn't a survival threshold and the archetypes aren't measured buildings. I present results as comparisons between homes and upgrades, with all assumptions editable and a clear limits section.

## Accomplishments that we're proud of
- An answer you can act on: hours of safety, and which upgrade buys more, for real heat waves.
- Physics I can check: analytic steady-state and NWS-chart tests, plus sensible orderings on real weather.
- A planner view that turns 64 simulations into "which homes need help first".
- It works for any US location and dates through NASA POWER, with no account and no key.

## What I learned
- Building heat transfer: sol-air temperature, thermal mass and time lag, why attics buffer roofs, and why night ventilation does little when nights stay hot.
- Psychrometrics, and how the NWS heat index is actually computed.
- How much grid resilience and housing quality together determine heat risk, and how cheap passive measures compare with batteries.

## What's next
- Calibrate against measured indoor temperatures from unconditioned homes during heat waves.
- Multi-zone homes (upstairs rooms), trees and neighbouring buildings, and fans.
- Tie the planner view to census housing data to estimate how many residents in each neighbourhood live in the most vulnerable housing types.
- Size backup power for cooling centres from the same model.

# Real-world applications
- **Residents and caregivers** can see how long they have and plan ahead: a cool room on a battery, when to leave for a cooling centre, which inexpensive upgrade to ask a landlord for.
- **Housing authorities and landlords** can prioritise cool roofs, attic insulation or shading where they buy the most safe hours per home.
- **City resilience planners** can see which housing types fail first in a blackout and target wellness checks, backup-powered cooling centres and retrofit programmes there.
- **Utilities and emergency managers** can turn outage-duration planning into a health metric (safe hours) rather than only customer-minutes interrupted.
- **Education:** a transparent, editable building model for teaching heat transfer and climate adaptation.

# References
1. Stone B, Mallen E, Rajput M, Gronlund CJ, Broadbent AM, Krayenhoff ES, Augenbroe G, O'Neill MS, Georgescu M. Compound climate and infrastructure events: how electrical grid failure alters heat wave risk. Environ Sci Technol. 2021. https://pmc.ncbi.nlm.nih.gov/articles/PMC9882910
2. Stone B, Gronlund CJ, Mallen E, et al. How blackouts during heat waves amplify mortality and morbidity risk. Environ Sci Technol. 2023. https://pmc.ncbi.nlm.nih.gov/articles/PMC10249403
3. NOAA/NWS Weather Prediction Center. The heat index equation. https://www.wpc.ncep.noaa.gov/html/heatindex_equation.shtml
4. NASA Prediction Of Worldwide Energy Resources (POWER), hourly API. https://power.larc.nasa.gov/

# Technologies used
Next.js, React, TypeScript, Tailwind CSS, Node.js, SVG, Python, NASA POWER API, Vitest, Playwright, GitHub Pages

# Built with
Next.js, React, TypeScript, Tailwind CSS, Node.js, SVG, Python, NASA POWER API, Vitest, Playwright, GitHub Pages

# Links
- GitHub: https://github.com/boandme/safehours
- Website: https://boandme.github.io/safehours/
