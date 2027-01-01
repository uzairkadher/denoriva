#!/usr/bin/env python3
"""Fail if any inline <script> in site HTML has a JS syntax error.

Born 1 Jan 2027: an image-dimension fixer corrupted three template
expressions on the homepage (`indexOf('x') alt="" width="1200"...`),
silently breaking the whole homepage inline script while static
fallback hid it. This guard makes that class of defect fail CI.
"""
import os
import re
import subprocess
import sys
import tempfile

ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
fails = []
checked = 0
for dp, dirs, fs in os.walk(ROOT):
    dirs[:] = [d for d in dirs if d not in (".git", "node_modules")]
    for fn in fs:
        if not fn.endswith(".html"):
            continue
        path = os.path.join(dp, fn)
        text = open(path, errors="ignore").read()
        for attrs, script in re.findall(r"<script([^>]*)>(.*?)</script>", text, re.S):
            if "src=" in attrs or "ld+json" in attrs or not script.strip():
                continue
            checked += 1
            with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as f:
                f.write(script)
                tmp = f.name
            r = subprocess.run(["node", "--check", tmp], capture_output=True, text=True)
            os.unlink(tmp)
            if r.returncode:
                first = [ln for ln in r.stderr.splitlines() if "SyntaxError" in ln]
                fails.append(f"{path}: {first[0] if first else 'syntax error'}")
print(f"inline scripts checked: {checked}, fails: {len(fails)}")
for fail in fails:
    print("FAIL", fail)
sys.exit(1 if fails else 0)
