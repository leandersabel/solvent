"""Checks that each rate source still answers in the form Solvent expects. Run by `make nightly`."""

import sys
from datetime import date, timedelta

sys.path.insert(0, "server")
from solvent import rates  # noqa: E402

day = (date.today() - timedelta(days=3)).isoformat()
checks = (
    ("currencies", rates.CURRENCIES_URL, rates.parse_currencies, {"USD", "CHF", "JPY"}),
    ("metals", rates.METALS_URL, rates.parse_metals, set(rates.METALS)),
)
failed = False
for name, url, parse, expected in checks:
    try:
        found = set(parse(rates._get(url.format(date=day))))
    except Exception as e:  # noqa: BLE001
        print(f"{name}: no answer ({e})")
        failed = True
        continue
    if not expected <= found:
        print(f"{name}: missing {sorted(expected - found)}")
        failed = True
    else:
        print(f"{name}: ok")
sys.exit(1 if failed else 0)
