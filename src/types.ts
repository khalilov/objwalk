export type WalkKey = string | number

export type DiffOperation = { type: 'set'; path: string[]; value: unknown } | { type: 'delete'; path: string[] }

export type PickOptions = {
  inherited?: boolean
  ignore?: readonly string[]
}

export type ParseOptions = {
  fallback?: unknown
  onError?: (error: unknown) => void
  reviver?: Parameters<typeof JSON.parse>[1]
}

export type StringifyOptions = {
  fallback?: string
  onError?: (error: unknown) => void
  replacer?: ParseOptions['reviver'] | Parameters<typeof JSON.stringify>[1]
  space?: string | number
}

export type SetOptions = {
  strict?: boolean
}

export type ValueType =
  | 'undefined'
  | 'boolean'
  | 'number'
  | 'bigint'
  | 'string'
  | 'symbol'
  | 'function'
  | 'object'
  | 'null'
  | 'array'

export type IsDiagnostic = {
  path: string
  expected: ValueType
  actual: ValueType | 'missing'
  reason: 'missing' | 'undefined' | 'type-mismatch'
}

export type IsOptions = {
  onMismatch?: (diagnostic: IsDiagnostic) => void
}
