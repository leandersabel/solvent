# Spec Delta

## MODIFIED Requirements

### Requirement: Connections are told apart without a readable address
Solvent MUST NOT store a readable client address. It SHALL use the address of the connection itself, or, when the operator declares N trusted proxies and their addresses and the connection comes from one of them, the Nth entry from the right of `X-Forwarded-For`, and no other forwarded header. Addresses of one IPv6 /64 network SHALL count as one connection, and an IPv4 address written as IPv6 as the IPv4 address.

#### Scenario: Database holds no address
- **WHEN** someone enters a wrong password
- **THEN** the server's database files do not contain the client's address in any readable form

#### Scenario: Trusted proxy
- **GIVEN** the server told to trust 1 proxy at 127.0.0.1 and a connection from it, refused after 30 wrong passwords
- **WHEN** a sign-in arrives from that connection with an `X-Forwarded-For` header of "203.0.113.9, 198.51.100.4", and another one with "203.0.113.9, 198.51.100.5"
- **THEN** the first is refused and the second is not, because the last entry counts

#### Scenario: Forwarded header ignored without a trusted proxy
- **GIVEN** the server told to trust no proxy and a connection refused after 30 wrong passwords
- **WHEN** a sign-in arrives from that connection with an `X-Forwarded-For` header of another address
- **THEN** it is refused

#### Scenario: Same IPv6 network
- **GIVEN** the server told to trust 1 proxy at 127.0.0.1 and the address 2001:db8:1:2::1 refused after 30 wrong passwords
- **WHEN** a sign-in arrives from 2001:db8:1:2:ffff::9, and another one from 2001:db8:1:3::1
- **THEN** the first is refused and the second is not

#### Scenario: IPv4 written as IPv6
- **GIVEN** the server told to trust 1 proxy at 127.0.0.1 and the address 203.0.113.9 refused after 30 wrong passwords
- **WHEN** a sign-in arrives from ::ffff:203.0.113.9
- **THEN** it is refused

#### Scenario: Forwarded header from a connection that is not a trusted proxy
- **GIVEN** the server told to trust 1 proxy at 192.0.2.1, and a connection from another address refused after 30 wrong passwords
- **WHEN** a sign-in arrives from that connection with an `X-Forwarded-For` header of another address
- **THEN** it is refused

#### Scenario: Forwarded address cannot be chosen by a direct client
- **GIVEN** the server told to trust 1 proxy at 192.0.2.1
- **WHEN** a direct connection enters 30 wrong passwords, each with a different `X-Forwarded-For` address
- **THEN** its next sign-in with the right password is refused with the status 429

## ADDED Requirements

### Requirement: An untrusted forwarded header is logged
Solvent SHALL write a warning to its log, at most once a minute, when an `X-Forwarded-For` header arrives from a connection that is not a trusted proxy. The warning contains no address.

#### Scenario: Header without a trusted proxy
- **GIVEN** the server told to trust no proxy
- **WHEN** a request arrives with an `X-Forwarded-For` header
- **THEN** the log holds a warning about a forwarded header from an untrusted connection, and it contains no address

#### Scenario: Header from a trusted proxy
- **GIVEN** the server told to trust 1 proxy at 127.0.0.1
- **WHEN** a request arrives from that proxy with an `X-Forwarded-For` header
- **THEN** the log holds no such warning

#### Scenario: Header repeated within a minute
- **GIVEN** the server told to trust no proxy
- **WHEN** 5 requests with an `X-Forwarded-For` header arrive within a minute
- **THEN** the log holds exactly one such warning

