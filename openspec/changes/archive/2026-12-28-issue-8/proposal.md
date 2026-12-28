## Why

People want to see how their wealth is spread, by categories that fit them, such as Liquidity. Issue #8 lets the user define dimensions and file holdings along them. Issue #9 builds the chart split on top.

## What Changes

- The user adds, renames and deletes dimensions, each with categories they name.
- The user files a holding in one category of each dimension, or leaves it unfiled, and changes this at any time.
- The list of holdings shows where each holding is filed.
- Solvent works fully without dimensions and with holdings that are not filed.

## Capabilities

### New Capabilities

- `dimensions`: dimensions, their categories and the filing of holdings.

### Modified Capabilities

None.

## Impact

Server: a record type for dimensions. Browser: a screen to manage dimensions, filing in the history of a holding and the categories in the list of holdings.
