"""Checks that each rate source still answers in the form Solvent expects. Run by `make nightly`."""

import sys
from datetime import date, timedelta

sys.path.insert(0, "server")
from solvent import rates  # noqa: E402

days = [(date.today() - timedelta(days=n)).isoformat() for n in range(1, 8)]
checks = (
    ("currencies", rates.CURRENCIES_URL, rates.parse_currencies, {"USD", "CHF", "JPY"}),
    ("metals", rates.METALS_URL, rates.parse_metals, set(rates.METALS)),
)
failed = False
for name, url, parse, expected in checks:
    # A source may lack a rate on a single day, so one complete recent day is enough.
    problem = ""
    for day in days:
        try:
            found = set(parse(rates._get(url.format(date=day))))
        except Exception as e:  # noqa: BLE001
            problem = f"no answer ({e})"
            continue
        if expected <= found:
            problem = ""
            break
        problem = f"missing {sorted(expected - found)}"
    if problem:
        print(f"{name}: {problem}")
        failed = True
    else:
        print(f"{name}: ok")
sys.exit(1 if failed else 0)
