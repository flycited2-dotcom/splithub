"""Replace the renamed Telegram contact in the live homepage, preserving live edits."""
from datetime import datetime
from pathlib import Path

import requests

from tools.price_sync.deploy_file import upload


def main():
    url = "https://splithub.ru/"
    old, new = b"Byttehnikaopt", b"Byttehopt"
    response = requests.get(url, params={"contact_check": datetime.now().timestamp()}, timeout=40)
    response.raise_for_status()
    before = response.content
    count = before.count(old)
    if not count:
        raise SystemExit("Old contact absent: no changes made")
    after = before.replace(old, new)
    target = Path(__file__).parent / "out" / "telegram-contact"
    target.mkdir(parents=True, exist_ok=True)
    (target / "index.before.html").write_bytes(before)
    (target / "index.html").write_bytes(after)
    # Refuse to overwrite changes made while this patch was being prepared.
    current = requests.get(url, params={"contact_check": datetime.now().timestamp()}, timeout=40)
    current.raise_for_status()
    if current.content != before:
        raise SystemExit("Homepage changed: prepare the patch again")
    upload([(target / "index.html", "index.html")])
    check = requests.get(url, params={"contact_check": datetime.now().timestamp()}, timeout=40)
    check.raise_for_status()
    if check.content != after:
        raise RuntimeError("Public homepage does not match the patched file")
    print(f"Updated {count} contact occurrences; public homepage verified")


if __name__ == "__main__":
    main()
