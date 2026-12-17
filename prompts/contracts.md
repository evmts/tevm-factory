# Contracts

Export address(string) returning lowercase 20-byte address, quantity(hex) returning BigInt from a canonical 0x quantity up to 256 bits, and hex(bigint). Invalid params throw code -32602.

[Reference](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/common)

## Tests first

Test leading zeros, oversized words, mixed-case address and round trips.

## Implementation

Implement strict EIP-1474 style encoders.
