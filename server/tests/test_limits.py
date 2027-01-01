from solvent import limits


def test_address_canonical_forms() -> None:
    assert limits.canonical_address("::ffff:203.0.113.9") == "203.0.113.9"
    assert limits.canonical_address("2001:db8:1:2::1") == limits.canonical_address(
        "2001:db8:1:2:ffff::9"
    )
    assert limits.canonical_address("2001:db8:1:2::1") != limits.canonical_address(
        "2001:db8:1:3::1"
    )


def test_forwarded_entry_counts_from_the_right() -> None:
    net = limits.parse_networks("10.0.0.0/24, bad")
    assert limits.client_address("10.0.0.1", "1.1.1.1, 2.2.2.2", 1, net) == "2.2.2.2"
    assert limits.client_address("10.0.0.1", "1.1.1.1, 2.2.2.2", 2, net) == "1.1.1.1"
    assert limits.client_address("10.0.0.1", "1.1.1.1", 0, net) == "10.0.0.1"
    assert limits.client_address("10.0.0.1", "junk", 1, net) == "10.0.0.1"
    assert limits.client_address("10.0.1.1", "1.1.1.1", 1, net) == "10.0.1.1"
    assert limits.client_address("10.0.0.1", "1.1.1.1", 1) == "10.0.0.1"
    assert limits.parse_networks("bad") == []


def test_subkey_is_not_the_secret() -> None:
    assert limits.subkey(b"secret") != b"secret"
    assert len(limits.subkey(b"secret")) == 32


def test_log_value_is_quoted_and_escaped() -> None:
    assert limits._quoted("ann\r\nFAKE\x1b[0m") == "'ann\\r\\nFAKE\\x1b[0m'"
