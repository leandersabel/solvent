"""Fail when scenario tests and spec scenarios do not match one to one.

Scenarios come from the living spec plus the deltas of changes not yet
archived. Tests are named "<capability> / <requirement> / <scenario>".
"""

import re
import sys
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parent.parent
def parse(path: Path):
    """Yield (section, requirement, scenario) with section "" for a living spec."""
    section = ""
    requirement = ""
    for line in path.read_text().splitlines():
        if m := re.match(r"## (ADDED|MODIFIED|REMOVED|RENAMED) Requirements", line):
            section = m.group(1)
        elif m := re.match(r"- (FROM|TO):\s*`### Requirement: (.+?)`\s*$", line):
            yield section, m.group(1), m.group(2)
        elif m := re.match(r"### Requirement: (.+?)\s*$", line):
            requirement = m.group(1)
            yield section, "REQ", requirement
        elif m := re.match(r"#### Scenario: (.+?)\s*$", line):
            yield section, "SCENARIO", f"{requirement}\0{m.group(1)}"


# capability -> requirement -> scenario names, from the living spec
living: dict[str, dict[str, set[str]]] = {}
for f in (root / "openspec/specs").glob("*/spec.md"):
    reqs = living.setdefault(f.parent.name, {})
    for _, kind, value in parse(f):
        if kind == "REQ":
            reqs.setdefault(value, set())
        elif kind == "SCENARIO":
            req, name = value.split("\0")
            reqs[req].add(name)

# the deltas of changes not archived yet are applied over it
for delta in sorted((root / "openspec/changes").glob("*/specs/*/spec.md")):
    if "archive" in delta.relative_to(root / "openspec/changes").parts[:1]:
        continue
    reqs = living.setdefault(delta.parent.name, {})
    renames: dict[str, str] = {}
    old = ""
    replaced: set[str] = set()
    for section, kind, value in parse(delta):
        if kind == "FROM":
            old = value
        elif kind == "TO":
            renames[old] = value
            if old in reqs:
                reqs[value] = reqs.pop(old)
        elif kind == "REQ" and section in ("ADDED", "MODIFIED"):
            reqs[value] = set()
            replaced.add(value)
        elif kind == "REQ" and section == "REMOVED":
            reqs.pop(value, None)
        elif kind == "SCENARIO":
            req, name = value.split("\0")
            if section in ("ADDED", "MODIFIED"):
                reqs[req].add(name)

scenarios: set[str] = {
    f"{cap} / {req} / {name}"
    for cap, reqs in living.items()
    for req, names in reqs.items()
    for name in names
}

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
