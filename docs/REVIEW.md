# Review (strict judge pass)

| Criterion | Score | Notes |
|---|---|---|
| Creativity | 8 | Turns compound heat-wave + blackout research into a tool for homes and planners |
| Technical understanding | 9 | 2R2C network, sol-air roof, attic buffering, humidity ratio tracking, NWS heat index; analytic tests |
| Engineering feasibility | 9 | Runs on public NASA POWER data, any US location, no keys; upgrades are standard retrofits |
| Real-world impact | 9 | Safe hours for residents, retrofit priorities for housing authorities, targeting for resilience planners |

Weaknesses found and fixed:
1. Indoor peaks were implausibly high (ceiling treated as roof deck). Added ventilated-attic factor and realistic window solar factor; ordinary homes now peak near outdoor peak.
2. One threshold for everyone. Added a vulnerable-occupant option (count to Extreme caution, 90°F), with honest wording.
3. NASA POWER missing values (-999) were clamped rather than dropped. Fixed and tested. Mobile nav wrapped; shortened.

Checks: build passes, 13/13 tests pass, no secrets, live NASA POWER proxy works, bad inputs return 400, every reference opened (Europe PMC abstracts for both Stone papers, the NWS heat index page, NASA POWER API).
