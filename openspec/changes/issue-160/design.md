## Decisions

- The share is computed from the group total and the assets total as bigint-safe figures in the main currency: `round(total * 100 / assetsTotal)`, half away from zero. Below half a percent (but above zero) it shows "<1%". With an assets total of zero no share is shown.
- It is computed in `balance.ts` and shown in the heading row beside the total.
