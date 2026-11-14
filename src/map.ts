import { type EachOptions } from './each'
import { createPath } from './helpers/createPath'
import { walkMap } from './helpers/walkMap'
import { type WalkKey } from './types'

export type MapCallback<TResult = unknown, TKey extends WalkKey = WalkKey, TValue = any> = (
  key: TKey,
  value: TValue,
  path: string
) => TResult

export type MapOptions = {
  descend?: EachOptions['descend']
  shallow?: boolean
}

type Map = {
  <TResult, TValue = any>(
    data: readonly TValue[],
    callback: MapCallback<TResult, number, TValue>,
    options: MapOptions & { shallow: true }
  ): TResult[]
  <TResult, TValue = any>(
    data: Record<string, TValue>,
    callback: MapCallback<TResult, string, TValue>,
    options: MapOptions & { shallow: true }
  ): Record<string, TResult>
  <TResult>(data: readonly unknown[], callback: MapCallback<TResult>, options?: MapOptions): TResult[]
  <TResult>(
    data: Record<string, unknown>,
    callback: MapCallback<TResult>,
    options?: MapOptions
  ): Record<string, TResult>
  <TResult>(
    data: Record<string, unknown> | readonly unknown[],
    callback: MapCallback<TResult>,
    options?: MapOptions
  ): Record<string, TResult> | TResult[]
}

export const map: Map = (
  data: Record<string, unknown> | readonly unknown[],
  callback: MapCallback<any, any>,
  { descend, shallow = false }: MapOptions = {}
) => {
  if (shallow === true) {
    const isArray = Array.isArray(data)
    let mapped: any = isArray ? [] : {}

    if (descend === undefined || descend({ key: undefined, value: data, path: '', segments: [] })) {
      mapped = isArray ? Array(data.length) : {}
      if (Array.isArray(data)) {
        data.every((value, key) => {
          Object.defineProperty(mapped, key, {
            value: callback(key, value, createPath('', key, true)),
            writable: true,
            enumerable: true,
            configurable: true,
          })

          return true
        })
      } else {
        Object.keys(data).every((key) => {
          Object.defineProperty(mapped, key, {
            value: callback(key, Reflect.get(data, key), createPath('', key, false)),
            writable: true,
            enumerable: true,
            configurable: true,
          })

          return true
        })
      }
    }

    return mapped
  }

  return walkMap(data, callback, descend)
}
