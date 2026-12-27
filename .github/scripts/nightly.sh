#!/bin/sh
# Succeeds if `product.md` sets a nightly build cadence.
grep -qiE '^- \*\*build cadence:\*\* nightly' openspec/product.md
