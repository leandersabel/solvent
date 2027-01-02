## Decisions

- The percentage is computed from the whole-unit figures as shown: `(end - start) / start * 100`, rounded half away from zero to one decimal, so it agrees with the amount. Computed in `period.ts` with bigint arithmetic; it returns null when the start is zero or negative.
- The decimal mark is ".", the sign is always shown.
