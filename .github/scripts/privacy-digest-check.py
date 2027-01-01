#!/usr/bin/env python3
"""Privacy <-> daily digest mismatch guard for denoriva.tech.

Fails CI if the privacy policy, digest page, or homepage subscribe form
stop agreeing with the live reality: a FREE DAILY digest, sent each
morning through Brevo, only to people who agreed by subscribing, with
an unsubscribe link in every email.

Usage:
  python3 privacy-digest-check.py            # check repo files (CI push/PR)
  python3 privacy-digest-check.py --live     # check https://denoriva.tech (scheduled)
"""
import re
import sys
import urllib.request
from pathlib import Path

AGREE = ("By subscribing you agree to receive the free daily Denoriva digest "
         "by email through Brevo. One email each morning, unsubscribe any time.")

# Phrases that mean the pages have drifted from reality again.
FORBIDDEN = [
    "once sending starts",          # digest already sends daily
    "weekly digest",                # it is daily, never weekly
    "share your email address with anyone else",  # Brevo processes it
    "contact form on the home page",              # form is on /contact/
    "Use the email form on the",    # /digest/ must carry its own form
]

# Page-specific drift phrases (Threads is a disabled platform; the word
# still exists in a homepage JS logo map, so only police visible policy text).
FORBIDDEN_PAGE = {"privacy": ["Threads"]}

REQUIRED = {
    "privacy": ["Brevo", "daily", "you agree", "unsubscribe",
                "date you subscribed", "contact@denoriva.tech",
                "Last updated:", "/digest/"],
    "digest": ["Brevo", "one email a day", AGREE, "/privacy/",
               "subform", "data-sub-btn", "unsubscribe"],
    "home": [AGREE, "/privacy/", "/digest/", "subform"],
}


def load_live():
    import shutil
    import subprocess
    pages = {}
    if shutil.which("curl"):
        for name, url in [("privacy", "https://denoriva.tech/privacy/"),
                          ("digest", "https://denoriva.tech/digest/"),
                          ("home", "https://denoriva.tech/")]:
            out = subprocess.run(
                ["curl", "-fsSL", "--retry", "3", "-A", "Mozilla/5.0", url],
                capture_output=True, timeout=60, check=True)
            pages[name] = out.stdout.decode("utf-8", "ignore")
        return pages
    for name, url in [("privacy", "https://denoriva.tech/privacy/"),
                      ("digest", "https://denoriva.tech/digest/"),
                      ("home", "https://denoriva.tech/")]:
        last = None
        for _ in range(3):
            req = urllib.request.Request(url, headers={
                "User-Agent": "Mozilla/5.0",
                "Accept-Encoding": "identity",
                "Connection": "close",
            })
            try:
                chunks = []
                with urllib.request.urlopen(req, timeout=30) as resp:
                    while True:
                        try:
                            chunk = resp.read(8192)
                        except http.client.IncompleteRead as e:
                            chunks.append(e.partial or b"")
                            break
                        if not chunk:
                            break
                        chunks.append(chunk)
                body = b"".join(chunks)
                if len(body) < 5000 or b"</html>" not in body.lower():
                    raise http.client.IncompleteRead(body)
                pages[name] = body.decode("utf-8", "ignore")
                break
            except Exception as e:  # retry transient live-read failures
                last = e
        else:
            raise last
    return pages


def load_repo():
    root = Path.cwd()
    return {
        "privacy": (root / "privacy/index.html").read_text(errors="ignore"),
        "digest": (root / "digest/index.html").read_text(errors="ignore"),
        "home": (root / "index.html").read_text(errors="ignore"),
    }


def main():
    pages = load_live() if "--live" in sys.argv else load_repo()
    errors = []
    for name, html in pages.items():
        text = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html))
        for needle in REQUIRED[name]:
            hay = html if needle.startswith("/") or needle in ("subform", "data-sub-btn") else text
            if needle not in hay:
                errors.append(f"{name}: missing required text: {needle!r}")
        for bad in FORBIDDEN + FORBIDDEN_PAGE.get(name, []):
            if bad.lower() in text.lower():
                errors.append(f"{name}: forbidden drift phrase present: {bad!r}")
    if errors:
        print("PRIVACY/DIGEST MISMATCH — fix before deploy:")
        for e in errors:
            print(" -", e)
        return 1
    print("privacy/digest agree check OK (daily, Brevo, agree, unsubscribe)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
