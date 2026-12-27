"""Fail when scenario tests and spec scenarios do not match one to one.

Scenarios come from the living spec plus the deltas of changes not yet
archived. Tests are named "<capability> / <requirement> / <scenario>".
"""

import re
import sys
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parent.parent
spec_files = list((root / "openspec/specs").glob("*/spec.md"))
for delta in (root / "openspec/changes").glob("*/specs/*/spec.md"):
    if "archive" not in delta.relative_to(root / "openspec/changes").parts[:1]:
        spec_files.append(delta)

scenarios: set[str] = set()
for f in spec_files:
    capability = f.parent.name
    requirement = ""
    for line in f.read_text().splitlines():
        if m := re.match(r"### Requirement: (.+?)\s*$", line):
            requirement = m.group(1)
        elif m := re.match(r"#### Scenario: (.+?)\s*$", line):
            scenarios.add(f"{capability} / {requirement} / {m.group(1)}")

tests: Counter[str] = Counter()
for f in (root / "tests/scenarios").glob("*.spec.ts"):
    for m in re.finditer(r"""\btest\(\s*(["'`])(.+?)\1""", f.read_text(), re.S):
        tests[m.group(2)] += 1

problems = [f"missing test: {s}" for s in sorted(scenarios - tests.keys())]
problems += [f"leftover test: {t}" for t in sorted(tests.keys() - scenarios)]
problems += [f"duplicate test: {t}" for t, n in sorted(tests.items()) if n > 1]
if problems:
    print("\n".join(problems))
    sys.exit(1)
print(f"{len(scenarios)} scenarios, {sum(tests.values())} tests: in line")
