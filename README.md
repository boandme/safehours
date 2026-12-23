# SafeHours

**Live site: https://boandme.github.io/smart-infrastructure-project/**

Simulates a home's indoor heat during a real heat wave when the power fails: a two-node (2R2C) building thermal model driven by
hourly NASA POWER weather, the NWS heat index, ranked passive upgrades, a battery-powered cool room, and a city-wide comparison.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # physics, heat index and scenario tests
```

- `lib/thermal.ts`: 2R2C model, sol-air roof, humidity, AC, cool room; `lib/heatindex.ts`: NWS Rothfusz heat index
- `lib/homes.ts`: archetypes and upgrades; `lib/weather.ts`: bundled heat waves and NASA POWER parser
- `app/api/simulate`, `app/api/compare`, `app/api/weather` (NASA POWER, no key)
- `data/events.json` is rebuilt by `scripts/fetch-weather.py`

Hosted on GitHub Pages: every push to `main` builds the static site, where the API handlers (`route.api.ts`) run in the browser. On a Node host, `npm run build && npm start` serves the same handlers as API routes. No environment variables. Planning and teaching tool, not a safety guarantee for any home.
