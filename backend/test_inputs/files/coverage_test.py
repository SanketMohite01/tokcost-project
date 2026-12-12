import os, requests, itertools

API_KEY = os.environ["FORTYGUARD_KEY"]
URL = "https://api.fortyguard.com/v1/heatmap"
HEADERS = {"api-key": API_KEY, "Content-Type": "application/json"}

def box(lon, lat, d=0.007):
    return {"type": "FeatureCollection", "features": [{
        "type": "Feature", "properties": {},
        "geometry": {"type": "Polygon", "coordinates": [[
            [lon-d, lat-d], [lon+d, lat-d], [lon+d, lat+d],
            [lon-d, lat+d], [lon-d, lat-d]]]}}]}

cities = {
    "New York (Manhattan)": (-73.9857, 40.7484),
    "Phoenix": (-112.0740, 33.4484),
    "Austin": (-97.7431, 30.2672),
    "Los Angeles": (-118.2437, 34.0522),
    "Chicago": (-87.6298, 41.8781),
}
dates = ["2024-07-15", "2025-07-15", "2026-07-15", "2026-12-01"]

for (name, (lon, lat)), date in itertools.product(cities.items(), dates):
    body = {
        "polygon_aoi": box(lon, lat),
        "date_time": {"start_date": date, "start_time": "14:00", "filter_type": 1},
        "granularity": 100,
    }
    r = requests.post(URL, headers=HEADERS, json=body)
    code = ""
    try:
        code = r.json().get("code", "OK")
    except Exception:
        pass
    print(f"{name:22} {date}  ->  {r.status_code}  {code}")