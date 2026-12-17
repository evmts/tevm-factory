# State

Export state() with get(address) default 0n, set(address,bigint), mine(), height(), snapshot() returning BigInt and revert(id) returning boolean. Reverting drops that snapshot and later ones.

[Reference](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/node)

## Tests first

Test nested snapshots, invalid IDs, storage isolation and block rollback.

## Implementation

State is per instance. Use persistent snapshots or deep copies, never a shared singleton.
