import os, json, time, requests

KEY = os.environ["FORTYGUARD_API_KEY"]
URL = "https://tos-mcp.app.fortyguard.com/mcp"
H = {
    "Authorization": f"Bearer {KEY}",
    "Content-Type": "application/json",
    "Accept": "application/json, text/event-stream",
}
_id = 0

def parse(r):
    ct = r.headers.get("content-type", "")
    if "text/event-stream" in ct:
        for line in r.text.splitlines():
            if line.startswith("data:"):
                return json.loads(line[5:].strip())
        return None
    return r.json() if r.text.strip() else None

def rpc(method, params=None, notify=False):
    global _id
    msg = {"jsonrpc": "2.0", "method": method}
    if params is not None:
        msg["params"] = params
    if not notify:
        _id += 1
        msg["id"] = _id
    t = time.time()
    r = requests.post(URL, headers=H, json=msg)
    r.encoding = "utf-8"                      # <-- moved here
    print(f"{method:22} HTTP {r.status_code} {time.time()-t:.2f}s")
    if "Mcp-Session-Id" in r.headers:
        H["Mcp-Session-Id"] = r.headers["Mcp-Session-Id"]
    if r.status_code >= 400:
        print("  ", r.text[:400])
        return None
    return None if notify else parse(r)

init = rpc("initialize", {
    "protocolVersion": "2025-03-26",
    "capabilities": {},
    "clientInfo": {"name": "eval-script", "version": "0.1"},
})
print("server:", json.dumps(init.get("result", {}).get("serverInfo", {})) if init else init)
rpc("notifications/initialized", notify=True)

tools = rpc("tools/list")
if tools:
    for t in tools["result"]["tools"]:
        if t["name"] in ("credit_balance", "monitoring"):
            print("\n", t["name"], "->", t.get("description", "")[:300])
            print(json.dumps(t.get("inputSchema"), indent=1)[:600])

    # env_params call, check the encoding of W/m²
    res = rpc("tools/call", {
        "name": "env_params",
        "arguments": {
            "latitude": 40.7484, "longitude": -73.9857, "temperature": 30,
            "date_time": {"start_date": "2025-07-15", "start_time": "14:00", "filter_type": 1},
        },
    })
    text = json.dumps(res, ensure_ascii=False) if res else ""
    print("\nencoding check: 'W/m²' present ->", "W/m²" in text, "| garbled 'Â²' present ->", "Â²" in text)

    # credit_balance
    res2 = rpc("tools/call", {"name": "credit_balance", "arguments": {}})
    print("\ncredit_balance:", json.dumps(res2, indent=1, ensure_ascii=False)[:1500] if res2 else res2)