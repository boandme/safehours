# SafeHours

Simulates a home's indoor heat during a real heat wave when the power fails: a two-node (2R2C) building thermal model driven by
hourly NASA POWER weather, the NWS heat index, ranked passive upgrades, a battery-powered cool room, and a city-wide comparison.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # physics, heat index and scenario tests
```

- `lib/thermal.ts`: 2R2C model, sol-air roof, humidity, AC, cool room; `lib/heatindex.ts`: NWS Rothfusz heat index
- `lib/homes.ts`: archetypes and upgrades; `lib/weather.ts`: bundled heat waves and NASA POWER parser
- `app/api/simulate`, `app/api/compare`, `app/api/weather` (NASA POWER proxy, no key)
- `data/events.json` is rebuilt by `scripts/fetch-weather.py`

Deploys to Vercel with no configuration and no environment variables. Planning and teaching tool, not a safety guarantee for any home.
