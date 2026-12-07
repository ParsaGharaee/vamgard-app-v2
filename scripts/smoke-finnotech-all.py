#!/usr/bin/env python3
"""Full smoke: pages + live Finnotech wiring for every service flow."""
from __future__ import annotations

import json
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SERVICES = ROOT / "src" / "components" / "services"
BASE = "http://localhost:3000"
TIMEOUT = 45

# Minimal dummy payloads so Finnotech validates / responds (not mock timeouts).
DUMMY_QUERY = {
    "mobile": "09121234567",
    "nationalCode": "0013542419",
    "nationalId": "0013542419",
    "nid": "0013542419",
    "user": "0013542419",
    "birthDate": "1365/01/01",
    "birthdate": "1365/01/01",
    "iban": "IR120170000000123456789001",
    "card": "6037991111111111",
    "deposit": "1234567890",
    "billId": "1234567890123",
    "payId": "1234567890123",
    "postalCode": "1234567890",
    "sayadId": "1234567890123456",
    "serialNo": "1234567890123456",
    "plateNumber": "12ب34567",
    "nationalCardSerial": "1234567890",
    "assessmentId": "00000000-0000-0000-0000-000000000001",
    "companyNationalId": "10101234567",
    "legalNationalId": "10101234567",
    "companyId": "10101234567",
    "domain": "example.ir",
    "barcode": "1234567890",
    "trackingCode": "1234567890",
    "version": "2",
    "type": "Water",
    "parameter": "1234567890123",
    "chequeType": "1",
    "licenseNumber": "1234567890",
    "bankCode": "062",
    "personType": "natural",
}

DUMMY_PATH = {
    "nationalCode": "0013542419",
    "nid": "0013542419",
    "user": "0013542419",
    "card": "6037991111111111",
}


def http_json(method: str, url: str, body: dict | None = None):
    data = None
    headers = {"Accept": "application/json"}
    if body is not None:
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json; charset=utf-8"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as res:
            raw = res.read().decode("utf-8", errors="replace")
            try:
                payload = json.loads(raw) if raw else {}
            except json.JSONDecodeError:
                payload = {"_raw": raw[:300]}
            return res.status, payload, None
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", errors="replace")
        try:
            payload = json.loads(raw) if raw else {}
        except json.JSONDecodeError:
            payload = {"_raw": raw[:300]}
        return e.code, payload, None
    except Exception as e:  # noqa: BLE001
        return None, None, str(e)


def extract_cases():
    cases = []
    for p in SERVICES.rglob("*Flow.tsx"):
        text = p.read_text(encoding="utf-8")
        rel = p.relative_to(SERVICES).as_posix()
        for m in re.finditer(
            r"inquire(Raw|Upload)\(\s*\{([\s\S]*?)\}\s*\)",
            text,
        ):
            kind, block = m.group(1), m.group(2)
            method_m = re.search(r'method:\s*"([^"]+)"', block)
            path_m = re.search(r'path:\s*"([^"]+)"', block)
            scope_m = re.search(r'scope:\s*"([^"]+)"', block)
            sid_m = re.search(r'serviceId:\s*"([^"]+)"', block)
            if not path_m:
                continue
            cases.append(
                {
                    "file": rel,
                    "kind": kind,
                    "method": method_m.group(1)
                    if method_m
                    else ("POST" if kind == "Upload" else "GET"),
                    "path": path_m.group(1),
                    "scope": scope_m.group(1) if scope_m else None,
                    "serviceId": sid_m.group(1) if sid_m else None,
                }
            )
        for m in re.finditer(r'inquireService\(\s*"([^"]+)"', text):
            cases.append(
                {
                    "file": rel,
                    "kind": "Service",
                    "method": None,
                    "path": None,
                    "scope": None,
                    "serviceId": m.group(1),
                }
            )
        for m in re.finditer(
            r"inquireService\(\s*([A-Z0-9_]+)\s*,",
            text,
        ):
            # constant refs — skip, covered by raw paths in same file
            pass

    seen = set()
    uniq = []
    for c in cases:
        key = (c["kind"], c.get("path"), c.get("serviceId"))
        if key in seen:
            continue
        seen.add(key)
        uniq.append(c)
    return uniq


def page_slugs():
    app = ROOT / "src" / "app" / "services"
    slugs = []
    for p in app.rglob("page.tsx"):
        # services/(parsa)/shahkar-verify/page.tsx -> shahkar-verify
        parts = p.relative_to(app).parts
        # drop page.tsx and route groups
        dirs = [x for x in parts[:-1] if not (x.startswith("(") and x.endswith(")"))]
        if dirs:
            slugs.append("/".join(dirs))
    return sorted(set(slugs))


def classify_api(status, payload, err):
    """PASS = reached Finnotech stack with structured response (ok or business error)."""
    if err:
        return "FAIL", f"network: {err}"
    if payload is None:
        return "FAIL", "empty"
    if isinstance(payload, dict):
        text = json.dumps(payload, ensure_ascii=False)
        bad = (
            "finnotech_unreachable",
            "gateway_unreachable",
            "ECONNREFUSED",
            "Cannot find module",
            "Internal Server Error",
        )
        for b in bad:
            if b.lower() in text.lower():
                return "FAIL", b
        # Structured Finnotech / BFF response
        if "ok" in payload:
            if payload.get("ok") is True:
                return "PASS", "ok:true"
            err_msg = payload.get("error") or payload.get("message") or "ok:false"
            # wiring works; Finnotech rejected dummy data
            return "PASS", f"ok:false:{str(err_msg)[:80]}"
        if payload.get("status") in ("DONE", "FAILED", "ERROR"):
            return "PASS", f"status:{payload.get('status')}"
        if status and status < 500:
            return "PASS", f"http:{status}"
    if status and status >= 500:
        return "FAIL", f"http:{status}:{str(payload)[:120]}"
    return "WARN", f"http:{status}:{str(payload)[:120]}"


def main():
    results = {
        "gateway": None,
        "pages": [],
        "apis": [],
        "summary": {},
    }

    # 1) Gateway
    st, payload, err = http_json("GET", f"{BASE}/api/gateway/health")
    g_ok = st == 200 and isinstance(payload, dict) and payload.get("ok") is True
    results["gateway"] = {"status": st, "payload": payload, "err": err, "pass": g_ok}

    # 2) Pages
    for slug in page_slugs():
        url = f"{BASE}/services/{slug}"
        st, _, err = http_json("GET", url)
        # pages return HTML — urllib may get 200 with non-json
        ok = st == 200 and not err
        if err and "Expecting value" not in str(err):
            # retry as plain
            try:
                with urllib.request.urlopen(url, timeout=TIMEOUT) as res:
                    st = res.status
                    ok = st == 200
                    err = None
            except urllib.error.HTTPError as e:
                st = e.code
                ok = False
            except Exception as e:  # noqa: BLE001
                ok = False
                err = str(e)
        results["pages"].append(
            {"slug": slug, "status": st, "pass": ok, "err": err}
        )
        time.sleep(0.05)

    # 3) APIs
    cases = extract_cases()
    for c in cases:
        if c["kind"] == "Upload":
            # Multipart without file should fail validation in BFF — still proves route exists
            st, payload, err = http_json(
                "POST",
                f"{BASE}/api/finnotech/upload",
                {
                    # wrong content-type intentionally; expect structured error not crash
                    "path": c["path"],
                    "method": c["method"],
                    "scope": c.get("scope"),
                },
            )
            verdict, detail = classify_api(st, payload, err)
            # upload expects multipart — 400/500 with message is OK if route exists
            if verdict == "FAIL" and st in (400, 415, 422) and payload:
                verdict, detail = "PASS", f"upload-route:{detail}"
            results["apis"].append({**c, "verdict": verdict, "detail": detail, "http": st})
            continue

        if c["kind"] == "Service" and c.get("serviceId"):
            st, payload, err = http_json(
                "POST",
                f"{BASE}/api/finnotech/inquire",
                {"serviceId": c["serviceId"], "params": DUMMY_QUERY},
            )
            verdict, detail = classify_api(st, payload, err)
            results["apis"].append({**c, "verdict": verdict, "detail": detail, "http": st})
            time.sleep(0.15)
            continue

        if c["kind"] == "Raw" and c.get("path"):
            body = {
                "method": c["method"],
                "path": c["path"],
                "pathParams": DUMMY_PATH,
                "query": DUMMY_QUERY,
                "body": DUMMY_QUERY if c["method"] not in ("GET", "HEAD") else None,
                "scope": c.get("scope"),
                "serviceId": c.get("serviceId"),
            }
            if body["body"] is None:
                del body["body"]
            st, payload, err = http_json(
                "POST", f"{BASE}/api/finnotech/raw", body
            )
            verdict, detail = classify_api(st, payload, err)
            results["apis"].append({**c, "verdict": verdict, "detail": detail, "http": st})
            time.sleep(0.2)
            continue

    pages_pass = sum(1 for x in results["pages"] if x["pass"])
    apis_pass = sum(1 for x in results["apis"] if x["verdict"] == "PASS")
    apis_fail = sum(1 for x in results["apis"] if x["verdict"] == "FAIL")
    apis_warn = sum(1 for x in results["apis"] if x["verdict"] == "WARN")
    results["summary"] = {
        "gateway_ok": g_ok,
        "pages": f"{pages_pass}/{len(results['pages'])}",
        "apis_pass": apis_pass,
        "apis_fail": apis_fail,
        "apis_warn": apis_warn,
        "apis_total": len(results["apis"]),
    }

    out = ROOT / "tmp-finnotech-smoke-report.json"
    out.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")

    print("=== SUMMARY ===")
    print(json.dumps(results["summary"], ensure_ascii=False, indent=2))
    print("gateway:", "PASS" if g_ok else "FAIL", results["gateway"])
    fails = [a for a in results["apis"] if a["verdict"] == "FAIL"]
    page_fails = [p for p in results["pages"] if not p["pass"]]
    if page_fails:
        print("\n=== PAGE FAILS ===")
        for p in page_fails:
            print(p)
    if fails:
        print("\n=== API FAILS ===")
        for a in fails:
            print(
                f"- {a['file']} [{a['kind']}] {a.get('path') or a.get('serviceId')} -> {a['detail']}"
            )
    warns = [a for a in results["apis"] if a["verdict"] == "WARN"]
    if warns:
        print("\n=== API WARNS ===")
        for a in warns[:20]:
            print(
                f"- {a['file']} [{a['kind']}] {a.get('path') or a.get('serviceId')} -> {a['detail']}"
            )
    print(f"\nreport: {out}")
    return 0 if g_ok and not fails and not page_fails else 1


if __name__ == "__main__":
    sys.exit(main())
