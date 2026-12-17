# Integration

Export createMemoryClient() returning an isolated {request: async(payload)=>result} implementing local EIP-1193 requests.

[Reference](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/memory-client)

## Tests first

Check two isolated clients, balance writes and reverts plus typed unknown-method errors.

## Implementation

Wire state() from ./state.mjs, dispatch(db,chainId,payload) from ./rpc.mjs and ../settings.json chainId. Never forward to another node.
