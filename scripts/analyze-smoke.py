import json
from collections import Counter
from pathlib import Path

r = json.loads(Path("tmp-finnotech-smoke-report.json").read_text(encoding="utf-8"))
c = Counter()
rows = []
for a in r["apis"]:
    d = a["detail"]
    if d.startswith("ok:true"):
        bucket = "live_ok"
    elif d.startswith("ok:false"):
        bucket = "live_reject"
    elif d.startswith("upload-route") or "upload" in d.lower():
        bucket = "upload_route"
    else:
        bucket = d.split(":")[0]
    c[bucket] += 1
    rows.append((bucket, a["file"], a.get("path") or a.get("serviceId"), d[:160], a.get("http")))

print("buckets:", dict(c))
print("\nLIVE OK:")
for x in rows:
    if x[0] == "live_ok":
        print("-", x[1], "->", x[2], "|", x[3])
print("\nLIVE REJECT (wired, Finnotech rejected dummy):")
for x in rows:
    if x[0] == "live_reject":
        print("-", x[1], "|", x[3])
print("\nOTHER:")
for x in rows:
    if x[0] not in ("live_ok", "live_reject"):
        print("-", x[0], x[1], "|", x[3])
