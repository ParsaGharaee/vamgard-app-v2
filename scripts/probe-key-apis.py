import json
import time
import urllib.error
import urllib.request

BASE = "http://localhost:3000"


def post(url, body):
    data = json.dumps(body).encode()
    req = urllib.request.Request(
        url, data=data, headers={"Content-Type": "application/json"}, method="POST"
    )
    try:
        with urllib.request.urlopen(req, timeout=45) as r:
            return r.status, json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())


cases = [
    (
        "nid",
        {
            "method": "GET",
            "path": "/facility/v2/clients/{clientId}/users/{nid}/cc/nidInquiry",
            "pathParams": {"nid": "0013542419"},
            "query": {"birthDate": "1365/01/01"},
            "scope": "facility:cc-nid-inquiry:get",
        },
    ),
    (
        "shahkar",
        {
            "method": "GET",
            "path": "/facility/v2/clients/{clientId}/shahkar/verify",
            "query": {"mobile": "09121234567", "nationalCode": "0013542419"},
            "scope": "facility:shahkar:get",
        },
    ),
    (
        "card2iban",
        {
            "method": "GET",
            "path": "/facility/v2/clients/{clientId}/cardToIban",
            "query": {"card": "6037991111111111", "version": "2"},
            "scope": "facility:card-to-iban:get",
        },
    ),
    (
        "iban",
        {
            "method": "GET",
            "path": "/oak/v2/clients/{clientId}/ibanInquiry",
            "query": {"iban": "IR120170000000123456789001"},
            "scope": "oak:iban-inquiry:get",
        },
    ),
    (
        "company",
        {
            "method": "GET",
            "path": "/kyb/v2/clients/{clientId}/companyInfo",
            "query": {"companyId": "10101234567"},
            "scope": "kyb:company-info:get",
        },
    ),
    (
        "bill",
        {
            "method": "GET",
            "path": "/billing/v2/clients/{clientId}/billingInquiry",
            "query": {"type": "Water", "parameter": "1234567890123"},
            "scope": "billing:cc-inquiry:get",
        },
    ),
    (
        "sayadSerial",
        {
            "method": "GET",
            "path": "/credit/v2/clients/{clientId}/sayadSerialInquiry",
            "query": {"sayadId": "1234567890123456"},
            "scope": "credit:sayad-serial-inquiry:get",
        },
    ),
    (
        "postal",
        {
            "method": "GET",
            "path": "/ecity/v2/clients/{clientId}/postalCode",
            "query": {"postalCode": "1234567890"},
            "scope": "ecity:cc-postal-code-inquiry:get",
        },
    ),
]

print("=== RAW ===")
for name, body in cases:
    code, payload = post(f"{BASE}/api/finnotech/raw", body)
    err = str(payload.get("error") or "")[:90]
    print(f"{name}: http={code} ok={payload.get('ok')} err={err}")
    time.sleep(0.15)

print("=== INQUIRE ===")
inquires = [
    ("facility-card-to-iban-v2", {"card": "6037991111111111", "version": "2"}),
    ("billing-inquiry-cc-get", {"type": "Water", "parameter": "1234567890123"}),
    ("kyb-company-info-get", {"companyId": "10101234567"}),
    ("facility-nid-inquiry-cc-get", {"nid": "0013542419", "birthDate": "1365/01/01"}),
]
for sid, params in inquires:
    code, payload = post(
        f"{BASE}/api/finnotech/inquire", {"serviceId": sid, "params": params}
    )
    err = str(payload.get("error") or "")[:90]
    print(f"{sid}: http={code} ok={payload.get('ok')} err={err}")
    time.sleep(0.15)
