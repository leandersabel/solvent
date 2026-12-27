## Why

The server already carries safeguards that serve the security standard in `product.md` and existing requirements, and the holding form accepts common ways of writing numbers. None has a requirement or scenario yet. The full build also runs on every push to main, while the cadence is nightly.

## What Changes

- Add requirements with scenarios for the request header check, the security headers, the refusal of an older record version and the retry hint after too many wrong passwords.
- Add a requirement with a scenario for the number writing the holding form accepts.
- Run the full build only in the nightly build, not on every push to main.
- Make the container log test start the real image.

## Capabilities

### Modified Capabilities
- `vault-access`: request header check, security headers, older record versions, retry hint.
- `holdings`: number writing.

## Impact

Tests, the `Makefile` and the container log test. Server and screens behave as they do now.
