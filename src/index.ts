import * as api from './api'
import { trace } from './helpers/trace'
export { config } from './config'
export {
  type DiffOperation,
  type EachCallback,
  type EachEntry,
  type EachOptions,
  type EnumerableOptions,
  type ExtractMapping,
  type IsDiagnostic,
  type IsOptions,
  type MapCallback,
  type MapOptions,
  type ObjwalkConfig,
  type ObjwalkObject,
  type ObjwalkTraceEntry,
  type ParseOptions,
  type PickOptions,
  type SetOptions,
  type StringifyOptions,
  type ValueType,
  type WalkKey,
} from './types'

export const each = /* @__PURE__ */ trace('each', api.each)
export const extract = /* @__PURE__ */ trace('extract', api.extract)
export const map = /* @__PURE__ */ trace('map', api.map)
export const merge = /* @__PURE__ */ trace('merge', api.merge)
export const pick = /* @__PURE__ */ trace('pick', api.pick)
export const set = /* @__PURE__ */ trace('set', api.set)
export const is = /* @__PURE__ */ trace('is', api.is)
export const flush = /* @__PURE__ */ trace('flush', api.flush)
export const equally = /* @__PURE__ */ trace('equally', api.equally)
export const diff = /* @__PURE__ */ trace('diff', api.diff)
export const clone = /* @__PURE__ */ trace('clone', api.clone)
export const parse = /* @__PURE__ */ trace('parse', api.parse)
export const stringify = /* @__PURE__ */ trace('stringify', api.stringify)
