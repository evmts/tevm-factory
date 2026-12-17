# Rpc

Export dispatch(db,chainId,{method,params=[]}) with eth_chainId, eth_blockNumber, eth_getBalance at latest, anvil_setBalance, evm_mine, evm_snapshot and evm_revert. Unknown method -32601 and invalid input -32602.

[Reference](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/jsonrpc)

## Tests first

Exercise unknown methods, malformed quantities, non-latest reads, reversible balances and chain ID.

## Implementation

Import helpers from ./contracts.mjs and consume the injected state port get, set, height, mine, snapshot, revert. Never mutate on a validation failure.
