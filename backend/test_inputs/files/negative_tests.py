import os, requests
KEY = os.environ["FORTYGUARD_KEY"]
BASE = "https://api.fortyguard.com/v1"

def show(name, r):
    print(f"{name:28} -> {r.status_code} {r.text[:200]}")

show("wrong key",   requests.get(f"{BASE}/status/abc123", headers={"api-key": "wrong"}))
show("missing key", requests.get(f"{BASE}/status/abc123"))
show("fake activity id", requests.get(f"{BASE}/status/abc123", headers={"api-key": KEY}))
show("empty body POST", requests.post(f"{BASE}/heatmap",
     headers={"api-key": KEY, "Content-Type": "application/json"}, json={}))