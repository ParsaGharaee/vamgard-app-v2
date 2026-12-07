import re
from pathlib import Path

t = Path("src/lib/finnotech/catalog.generated.ts").read_text(encoding="utf-8")
ids = re.findall(r'id:\s*"([^"]+)"', t)
print("count", len(ids))
for needle in [
    "card-to-iban",
    "iban-inquiry",
    "company-info",
    "cc-inquiry",
    "sayad-serial",
    "nid-inquiry",
    "shahkar",
    "corporate-journal",
    "transaction-credit",
]:
    hits = [i for i in ids if needle in i]
    print(needle, hits[:12])
