"""Fetch hourly weather for bundled heat-wave events from NASA POWER (public API, no key) into data/events.json.
Parameters: T2M (air temperature at 2 m, C), RH2M (relative humidity, %), ALLSKY_SFC_SW_DWN (global horizontal
irradiance, W/m^2 hourly average), WS2M (wind speed at 2 m, m/s). Times are local standard time (LST)."""
import json, os, urllib.request, time
EVENTS = [
    ("phoenix-2023", "Phoenix, AZ", 33.45, -112.07, "20230714", "20230721", "July 2023 heat wave"),
    ("houston-2024", "Houston, TX", 29.76, -95.37, "20240708", "20240715", "July 2024"),
    ("portland-2021", "Portland, OR", 45.52, -122.68, "20210625", "20210701", "June 2021 heat dome"),
    ("austin-2023", "Austin, TX", 30.27, -97.74, "20230815", "20230822", "August 2023 heat wave"),
    ("atlanta-2019", "Atlanta, GA", 33.75, -84.39, "20190524", "20190531", "May 2019 heat wave"),
    ("detroit-2024", "Detroit, MI", 42.33, -83.05, "20240617", "20240624", "June 2024 heat wave"),
    ("newyork-2006", "New York, NY", 40.75, -73.94, "20060715", "20060722", "July 2006 heat wave"),
    ("lasvegas-2024", "Las Vegas, NV", 36.17, -115.14, "20240705", "20240712", "July 2024 heat wave"),
]
out = []
for key, city, lat, lon, s, e, label in EVENTS:
    url = (f"https://power.larc.nasa.gov/api/temporal/hourly/point?parameters=T2M,RH2M,ALLSKY_SFC_SW_DWN,WS2M"
           f"&community=RE&longitude={lon}&latitude={lat}&start={s}&end={e}&format=JSON&time-standard=LST")
    with urllib.request.urlopen(url, timeout=120) as r:
        d = json.load(r)
    p = d["properties"]["parameter"]
    hours = sorted(p["T2M"].keys())
    rows = [[h, p["T2M"][h], p["RH2M"][h], max(0, p["ALLSKY_SFC_SW_DWN"][h]), p["WS2M"][h]] for h in hours]
    rows = [r for r in rows if r[1] > -900 and r[2] > -900 and r[3] > -900 and r[4] > -900]
    out.append({"key": key, "city": city, "lat": lat, "lon": lon, "label": label, "start": s, "end": e, "hours": rows})
    print(key, len(rows), max(r[1] for r in rows))
    time.sleep(1)
json.dump({"source": "NASA POWER hourly API (power.larc.nasa.gov), community RE, local standard time", "events": out},
          open(os.path.join(os.path.dirname(__file__), "..", "data", "events.json"), "w"), separators=(",", ":"))
