export type EnumerableOptions = { enumerable?: boolean }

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
  'undefined' | 'boolean' | 'number' | 'bigint' | 'string' | 'symbol' | 'function' | 'object' | 'null' | 'array'

export type IsDiagnostic = {
  path: string
  expected: ValueType
  actual: ValueType | 'missing'
  reason: 'missing' | 'undefined' | 'type-mismatch'
}

export type IsOptions = {
  onMismatch?: (diagnostic: IsDiagnostic) => void
}

export type EachCallback<TKey extends WalkKey | undefined = WalkKey, TValue = any, TMetadata extends boolean = true> = (
  key: TKey,
  value: TValue,
  ...metadata: TMetadata extends true ? [path: string, segments: WalkKey[]] : []
) => unknown

export type EachEntry<TMetadata extends boolean = true> = {
  key: WalkKey | undefined
  value: any
} & (TMetadata extends true ? { path: string; segments: WalkKey[] } : {})

export type EachOptions<TMetadata extends boolean = true> = {
  metadata?: TMetadata
  root?: boolean
  shallow?: boolean
  descend?: (entry: EachEntry<TMetadata>) => boolean
} & (TMetadata extends true ? { metadata?: true } : { metadata: false })

export type MapCallback<TResult = unknown, TKey extends WalkKey = WalkKey, TValue = any> = (
  key: TKey,
  value: TValue,
  path: string
) => TResult

export type MapOptions = {
  descend?: EachOptions['descend']
  shallow?: boolean
}

export type ExtractMapping = Record<string, string | string[]>

export type ObjwalkObject = Record<string, any>

export type ObjwalkTraceEntry = {
  method:
    | 'each'
    | 'extract'
    | 'map'
    | 'merge'
    | 'pick'
    | 'set'
    | 'is'
    | 'flush'
    | 'equally'
    | 'diff'
    | 'clone'
    | 'parse'
    | 'stringify'
  duration: number
}

type Trace = (entry: ObjwalkTraceEntry) => void

type PathSettings = {
  cache: number | null
}

export type ObjwalkConfig = {
  paths?: PathSettings
  trace?: Trace | null
}

export type ObjwalkSettings = {
  paths: PathSettings
  trace?: Trace
}
