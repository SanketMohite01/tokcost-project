import os, requests

API_KEY = os.environ["FORTYGUARD_KEY"]
URL = "https://api.fortyguard.com/v1/heatmap"
H = {"api-key": API_KEY, "Content-Type": "application/json"}

def rect(w, s, e, n):
    return [[w,s],[e,s],[e,n],[w,n],[w,s]]

def body(coords):
    return {"polygon_aoi": {"type": "FeatureCollection", "features": [{
                "type": "Feature", "properties": {},
                "geometry": {"type": "Polygon", "coordinates": [coords]}}]},
            "date_time": {"start_date": "2025-07-15", "start_time": "14:00", "filter_type": 1},
            "granularity": 100}

W, E, S, N = -74.0170, -74.0030, 40.7050, 40.7180
mx, my = (W + E) / 2, (S + N) / 2

tests = {
    "SW quadrant": rect(W, S, mx, my),
    "SE quadrant": rect(mx, S, E, my),
    "NW quadrant": rect(W, my, mx, N),
    "NE quadrant": rect(mx, my, E, N),
    "south strip (40.705-40.710)": rect(-74.0100, 40.7050, -74.0050, 40.7100),
    "north strip (40.715-40.718)": rect(-74.0100, 40.7150, -74.0050, 40.7180),
}

for name, c in tests.items():
    r = requests.post(URL, headers=H, json=body(c))
    print(f"{name:30} -> {r.status_code} {r.json().get('code', 'OK')}")