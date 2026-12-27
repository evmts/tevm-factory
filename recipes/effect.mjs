import spec from './errors.json' with { type: 'json' }

const types = { code: 'number', statusCode: 'number', cause: 'unknown', value: 'unknown', data: 'unknown', unmatchedEvent: 'boolean' }

function errorType([name, fields]) {
  const declarations = fields.split(' ').map(token => {
    const [field, type] = token.split(':')
    const hint = field === 'unmatchedEvent?' ? '  /** Only for logs whose signature is absent from this ABI. */\n' : ''
    return hint + '  ' + field + ': ' + (type ?? types[field.replace('?', '')] ?? 'string')
  })
  return `export error ${name}Error {\n${declarations.join('\n')}\n}`
}

function union(name, keys) {
  return `export type ${name}Error =\n` + keys.map(key => '  | ' + key + 'Error').join('\n')
}

function toWire([name, [fields, code]]) {
  const values = ['transport', fields.includes('method') ? 'method: err.method' : 'method',
    'code: ' + (code ?? 'err.code'), 'message: err.message']
  if (fields.includes('data?')) values.push('data: err.data')
  values.push('cause: err')
  const body = values.join(', ').length > 84 ? '\n      ' + values.join(',\n      ') + ',\n    ' : ' ' + values.join(', ') + ' '
  return `  if (err instanceof ${name}Error) {
    return new TransportError({${body}})
  }`
}

function fromWire([name, [fields, code]]) {
  const values = fields.replace(' raw?', '').replace('?', '').split(' ')
  return `  if (code === ${code}) {
    return new ${name}Error({ ${values.join(', ')} })
  }`
}

export function errors({ engine, rpc, domain } = spec) {
  const standard = Object.entries(rpc).filter(([name]) =>
    !['JsonRpcInternal', 'ExecutionReverted', 'GasCapExceeded'].includes(name))
  const declarations = [...Object.entries(engine), ...Object.entries(rpc).map(([name, [fields]]) =>
    [name, fields]), ...Object.entries(domain)]
  const wire = [...standard, ...['GasCapExceeded', 'ExecutionReverted', 'JsonRpcInternal'].map(name => [name, rpc[name]])]
  const specials = {
    NodeClosed: '`Node is closed during ${err.operation}`',
    ZevmBinding: 'err.reason'
  }
  const source = `// Typed Effect error hierarchy for tevm-effect.
// Every failure mode is an explicit, matchable tagged error covering ZEVM native
// bindings, JSON-RPC 2.0 wire errors, runtime modes, transport, storage, and codec.

${declarations.map(errorType).join('\n\n')}

/** Union of all structured JSON-RPC errors returned by ZEVM or a remote Ethereum node. */
${union('Rpc', Object.keys(rpc))}

/** Complete union of domain errors produced across tevm-effect. */
${union('Tevm', [...Object.keys(engine), 'Rpc', ...Object.keys(domain)])}

export interface RawJsonRpcError {
  readonly code: number
  readonly message: string
  readonly data?: unknown
}

/**
 * Map a raw JSON-RPC 2.0 error object from ZEVM (or an upstream node) into the
 * exact typed Effect error matching the ZEVM JSON-RPC contract.
 */
export function classifyRpcError(method: string, payload: RawJsonRpcError): RpcError {
  const { code, message, data } = payload
${standard.map(fromWire).join('\n')}
  const lowerMessage = message.toLowerCase()
  if (code === ${rpc.ExecutionReverted[1]} || lowerMessage.includes("revert")) {
    return new ExecutionRevertedError({
      method,
      message,
      data: typeof data === "string" ? data : undefined,
    })
  }
  if (code === ${rpc.GasCapExceeded[1]} && lowerMessage.includes("gas limit")) {
    return new GasCapExceededError({ method, message })
  }
  return new JsonRpcInternalError({ method, code, message, data })
}

/** Convert any RpcError or engine error into a TransportError while preserving code & cause. */
export function toTransportError(transport: string, method: string | undefined, err: unknown): TransportError {
  if (err instanceof TransportError) {
    return err
  }
${wire.map(toWire).join('\n')}
${Object.entries(specials).map(([name, message]) => `  if (err instanceof ${name}Error) {
    return new TransportError({ transport, method, message: ${message}, cause: err })
  }`).join('\n')}
  const msg = err instanceof Error ? err.message : String(err)
  return new TransportError({ transport, method, message: msg, cause: err })
}
`
  return { 'src/errors.vibe': source }
}
