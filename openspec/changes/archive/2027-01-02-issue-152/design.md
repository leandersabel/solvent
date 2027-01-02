# Design

## Decisions

- `addHolding` takes an optional `filed` map and stores it on the new holding in the same write, so filing cannot fail separately from adding.
- The fields reuse the markup of the filing choice on the screen of a holding.
