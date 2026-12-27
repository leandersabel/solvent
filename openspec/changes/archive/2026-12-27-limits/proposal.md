## Why

The server must stay safe when someone sends it too much, a sign-in must not last forever, and the server must keep no trace of who connects. These rules are built but have no requirement or scenario yet.

## What Changes

- Add requirements with scenarios for the size limits, the 12-hour sign-in and the rule that no client address is ever logged.
- Make the server log no client address however it is started, including the built-in server of `solvent serve`.

## Capabilities

### Modified Capabilities
- `vault-access`: size limits, the length of a sign-in and no client address in logs.

## Impact

Server request handling and start-up. The per-username limit on wrong passwords stays as it is. Further protection of sign-in belongs to issue #3.
