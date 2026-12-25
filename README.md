# SafeHours

**Live site: https://boandme.github.io/safehours/**

For people without backup power, the family members who check on them, and the housing and resilience planners who decide which
homes to fix first. SafeHours simulates a home's indoor heat during a real heat wave when the power fails, and turns it into a
plan: the time to be somewhere cool, the dangerous hours as clock times, the biggest single fix, and battery sizing for one cool
room. The plan prints on one page with space to write in the nearest cooling center and who checks on you.

![The simulator: be somewhere cool by a set time, the dangerous hours, the biggest fix](docs/screenshots/02-simulator.png)

## How it works
A two-node (2R2C) building thermal model driven by hourly NASA POWER weather, with a sol-air roof, humidity tracking, night
ventilation and air conditioning until the power fails. The NWS heat index (Rothfusz regression) decides when the home reaches
Caution, Extreme caution, Danger or Extreme danger. Passive upgrades are re-simulated and ranked by safe hours gained, and a
city-wide table runs 64 simulations across eight heat waves and four housing types.

## Run it
```bash
npm install
npm run dev        # http://localhost:3000
npm test           # physics, heat index and scenario tests
```

- `lib/thermal.ts`: 2R2C model, sol-air roof, humidity, AC, cool room; `lib/heatindex.ts`: NWS Rothfusz heat index
- `lib/plan.ts`: the outage plan and the dangerous-hour windows
- `lib/homes.ts`: archetypes and upgrades; `lib/weather.ts`: bundled heat waves and NASA POWER parser
- `app/api/simulate`, `app/api/compare`, `app/api/weather` (NASA POWER, no key)
- `data/events.json` is rebuilt by `scripts/fetch-weather.py`

Hosted on GitHub Pages: every push to `main` builds the static site, where the API handlers (`route.api.ts`) run in the browser. On a Node host, `npm run build && npm start` serves the same handlers as API routes. No environment variables.

## Sources and limits
- Weather: NASA POWER hourly data (power.larc.nasa.gov). Heat index: NOAA/NWS Rothfusz regression.
- Evidence on blackouts and heat: Stone et al., Environ Sci Technol 2021 and 2023.
- A planning and teaching tool built on a simplified building model. It doesn't predict conditions in any specific home or
  replace local health guidance. Times are local standard time, as in the weather data.
