# -*- coding: utf-8 -*-
"""Replace mock setTimeout+mockResponse blocks with live inquireRaw calls."""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "src" / "components" / "services"
IMPORT_LINE = 'import { inquireRaw } from "@/src/lib/finnotech/api-client";\n'

# Matches: // GET /foo/bar?a=${x}&b=2   OR  // POST /foo
COMMENT_RE = re.compile(
    r"^[ \t]*//\s*(GET|POST|PUT|DELETE)\s+(/[^\s?]+)(?:\?([^\n]*))?\s*$",
    re.M,
)

# Block from await new Promise timeout through mockResponse assignment end
MOCK_BLOCK_RE = re.compile(
    r"[ \t]*await new Promise\(\(r\) => setTimeout\(r, \d+\)\);\s*"
    r"const mockResponse = \{[\s\S]*?\n[ \t]*\};\s*"
    r"(?:[ \t]*setTrackId\(mockResponse\.trackId\);\s*)?"
    r"(?:[ \t]*setResult\(mockResponse\.result\);\s*)?",
    re.M,
)


def parse_query(qs: str | None) -> tuple[str, str]:
    """Return (queryObjectLiteral, bodyHint). Variables like ${card} become card."""
    if not qs:
        return "{}", ""
    parts = []
    for pair in qs.split("&"):
        if not pair:
            continue
        if "=" not in pair:
            continue
        k, v = pair.split("=", 1)
        k = k.strip()
        v = v.strip()
        m = re.fullmatch(r"\$\{([^}]+)\}", v)
        if m:
            parts.append(f"        {k}: String({m.group(1)})")
        else:
            # static or template leftovers
            lit = v.replace("`", "\\`")
            parts.append(f'        {k}: "{lit}"')
    return "{\n" + ",\n".join(parts) + "\n      }", ""


def build_live_call(method: str, path: str, qs: str | None) -> str:
    query_lit, _ = parse_query(qs)
    is_get = method.upper() == "GET"
    lines = [
        "      const live = await inquireRaw({",
        f'        method: "{method.upper()}",',
        f'        path: "{path}",',
    ]
    if is_get:
        if query_lit != "{}":
            lines.append(f"        query: {query_lit},")
    else:
        # treat query-like template as body for POST
        if query_lit != "{}":
            lines.append(f"        body: {query_lit},")
        elif qs:
            lines.append(f"        query: {query_lit},")
    lines += [
        "      });",
        "      if (!live.ok) {",
        '        throw new Error(typeof live.error === "string" ? live.error : "خطا در استعلام فینوتک");',
        "      }",
        "      setTrackId(String(live.trackId || \"\"));",
        "      setResult(live.result as any);",
    ]
    return "\n".join(lines) + "\n"


def ensure_import(src: str) -> str:
    if "inquireRaw" in src:
        return src
    # after first import block line using @/ or relative
    m = re.search(r'(import .+?;\n)', src)
    if not m:
        return IMPORT_LINE + src
    # insert after last import
    imports = list(re.finditer(r'^import .+?;\n', src, re.M))
    if not imports:
        return IMPORT_LINE + src
    last = imports[-1]
    return src[: last.end()] + IMPORT_LINE + src[last.end() :]


def transform(src: str) -> tuple[str, int]:
    # Find comment immediately before a mock block
    count = 0
    out = src
    # Work iteratively
    while True:
        mock = MOCK_BLOCK_RE.search(out)
        if not mock:
            break
        # Look backwards for comment within 300 chars
        start = mock.start()
        window = out[max(0, start - 400) : start]
        cm = None
        for m in COMMENT_RE.finditer(window):
            cm = m
        if not cm:
            # skip this mock — mark so we don't loop forever
            out = out[: mock.start()] + "/* MOCK_SKIP */" + out[mock.start() + 5 :]
            continue
        method, path, qs = cm.group(1), cm.group(2), cm.group(3)
        live = build_live_call(method, path, qs)
        # Replace from comment start (absolute) through mock end
        abs_comment_start = max(0, start - 400) + cm.start()
        # include leading whitespace of comment line already in cm
        out = out[:abs_comment_start] + live + out[mock.end() :]
        count += 1
    out = out.replace("/* MOCK_SKIP */await", "await")
    if count:
        out = ensure_import(out)
    return out, count


def main() -> None:
    total = 0
    files = 0
    for path in sorted(ROOT.rglob("*Flow.tsx")):
        text = path.read_text(encoding="utf-8")
        if "mockResponse" not in text and "setTimeout(r," not in text:
            continue
        new, n = transform(text)
        if n:
            path.write_text(new, encoding="utf-8")
            print(f"{path.relative_to(ROOT)}: {n}")
            total += n
            files += 1
    print(f"DONE files={files} replacements={total}")


if __name__ == "__main__":
    main()
