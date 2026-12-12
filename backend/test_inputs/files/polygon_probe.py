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

tests = {
    "SE strip land side (-74.010..-74.005)": rect(-74.0100, 40.7050, -74.0050, 40.7115),
    "SE strip east edge (-74.005..-74.003)": rect(-74.0050, 40.7050, -74.0030, 40.7115),
    "middle of East River (water only)":     rect(-73.9890, 40.7000, -73.9860, 40.7030),
    "middle of Hudson (water only)":         rect(-74.0250, 40.7300, -74.0220, 40.7330),
    "Central Park (land only)":              rect(-73.9700, 40.7700, -73.9650, 40.7740),
}

for name, c in tests.items():
    r = requests.post(URL, headers=H, json=body(c))
    print(f"{name:42} -> {r.status_code} {r.json().get('code', 'OK')}")