# SafeHours: how long does a home stay safe when the grid fails in a heat wave?

## Problem
Air conditioning is life-support infrastructure during extreme heat, and it fails with the grid.
Stone et al. (Environ Sci Technol 2021, [PMC9882910](https://pmc.ncbi.nlm.nih.gov/articles/PMC9882910))
report that US blackout events (≥1 h, ≥50,000 customers) rose by more than 60% over the most recent
5-year reporting period. Their building-energy simulations of concurrent heat wave and blackout events in
Atlanta, Detroit and Phoenix exposed 68–100% of the urban population to elevated risk of heat
exhaustion or heat stroke. A follow-up (Stone et al. 2023, [PMC10249403](https://pmc.ncbi.nlm.nih.gov/articles/PMC10249403))
found a multiday blackout more than doubles estimated heat-related mortality in all three cities, and
recommends grid resilience plus tree canopy and high-albedo roofs.

These results come from research-grade models (WRF + building energy models). A household, landlord,
housing authority or city planner can't easily ask: *for this kind of home, in this climate, how many
hours until indoor conditions become dangerous, and which upgrade buys the most safe hours?*

## Who it helps
Residents of older or manufactured homes, people caring for older adults; public-housing and
resilience planners deciding between cool roofs, shading, insulation, cooling-center backup power or
small batteries; students learning building physics.

## Solution
A web app with a transparent, tested building thermal model:
- **Weather:** real hourly weather (temperature, humidity, solar radiation, wind) for documented heat
  waves, bundled from NASA POWER (e.g., Phoenix July 2023, Houston during the July 2024 Hurricane Beryl
  outages, Pacific Northwest June 2021), plus live fetch of any US location and dates from the NASA
  POWER API (public, no key).
- **Home model:** a lumped 2R2C thermal network (indoor air + building mass), with envelope
  conduction, sol-air roof temperature (absorptance), window solar gain (SHGC), infiltration and
  optional night ventilation, internal gains. Archetypes (1960s uninsulated, 2000s code-built,
  top-floor apartment, manufactured home) with every parameter editable.
- **Blackout scenario:** AC holds the setpoint until the outage starts; then the house floats.
- **Health metric:** indoor heat index using the NWS Rothfusz regression, mapped to the NWS categories
  (Caution, Extreme Caution, Danger, Extreme Danger); "safe hours" = time until indoor heat index first
  reaches Danger (103°F).
- **Upgrades compared in one run:** cool roof, attic insulation, window shading/film, night flushing,
  and a battery-powered "cool room" (one room, small AC), with the battery size needed for N hours.
- **City planner view:** run every archetype across the bundled heat waves → table of safe hours.

## Novelty
Searches: "heat wave power outage indoor temperature simulator web tool passive survivability home
calculator", "Stone 2023 compound heat wave blackout ...". I found research studies (Stone 2021/2023,
an Austin single-family study, an LBNL "cool room" paper) and full building-simulation engines, but no
simple interactive tool that answers the question for a given home and a real heat wave.

## Ideas considered
1. SafeHours: heat wave + blackout indoor survivability simulator (chosen)
2. Lead service line replacement scheduler (data too fragmented)
3. Bridge deterioration Markov model + budget optimizer (NBI data)
4. Home medical device outage battery planner (emPOWER + EIA-861)
5. EMS station placement / response-time coverage
6. Cooling-centre access gap planner (OSM + census)
7. Stormwater green-infrastructure sizing
8. Hospital flood-exposure mapper

## Scoring (0-10; criteria: creativity, technical understanding, engineering feasibility, real-world impact)
| Idea | Creativity | Technical | Feasibility | Impact | Mean |
|---|---|---|---|---|---|
| SafeHours | 8 | 9 | 9 | 9 | **8.75** |
| Medical device outage planner | 8 | 7 | 8 | 8 | 7.75 |
| Bridge Markov + budget | 6 | 9 | 8 | 7 | 7.50 |
| Lead line scheduler | 8 | 8 | 5 | 9 | 7.50 |

## Critique and refinement
**Round 1. "A 2-node model is too crude to trust."** Validate numerically: analytic step response and
steady-state energy balance in tests; show assumptions; frame outputs as comparisons between upgrades
(relative), with editable parameters; cite the research models it simplifies.

**Round 2. "Heat index isn't a survival threshold; people differ."** Use the official NWS heat index
and its categories, report hours in each, and never claim "safe" in an absolute sense. Label as
planning/education, link to heat safety guidance.

**Round 3. "Live weather APIs fail."** Bundle the heat waves; live fetch is optional with a clear error.

## Final scope
Next.js + TypeScript + Tailwind. `/` landing, `/simulate` (city/heat wave + home + blackout + upgrades),
`/compare` (planner table), `/method`. `lib/thermal.ts`, `lib/heatindex.ts`, `lib/weather.ts`, tested.
API: `POST /api/simulate`, `GET /api/weather` (NASA POWER proxy with validation).
