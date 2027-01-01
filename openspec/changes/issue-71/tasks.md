## 1. Tests
- [x] 1.1 Scenario tests for the added and modified scenarios (test subagent)

## 2. Code
- [x] 2.1 Rename the cookie to `__Host-solvent_session`, add `Secure` to its deletion, and update existing tests that use the old name
- [x] 2.2 Sign-in replaces the presented session with a new token
- [x] 2.3 Password change rotates the current token
- [x] 2.4 `includeSubDomains` in the transport security header
- [x] 2.5 Safety headers on answers waitress writes itself
