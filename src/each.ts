import { walkArrayValues } from './helpers/walkArrayValues'
import { walkArray } from './helpers/walkArray'
import { createPath } from './helpers/createPath'
import { isWalkable } from './helpers/isWalkable'
import { type WalkKey } from './types'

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

type DictionaryValue<TData> = TData extends unknown ? TData[keyof TData] : never

type Each = {
  <TData extends readonly unknown[], TMetadata extends boolean = true>(
    data: TData,
    callback: EachCallback<number, TData[number], TMetadata>,
    options: EachOptions<TMetadata> & { shallow: true; root?: false }
  ): void
  <TData extends Record<string, unknown>, TMetadata extends boolean = true>(
    data: TData,
    callback: EachCallback<string, DictionaryValue<TData>, TMetadata>,
    options: EachOptions<TMetadata> & { shallow: true; root?: false }
  ): void
  <TData extends readonly unknown[], TMetadata extends boolean = true>(
    data: TData,
    callback: EachCallback<number | undefined, TData[number] | TData, TMetadata>,
    options: EachOptions<TMetadata> & { shallow: true }
  ): void
  <TData extends Record<string, unknown>, TMetadata extends boolean = true>(
    data: TData,
    callback: EachCallback<string | undefined, DictionaryValue<TData> | TData, TMetadata>,
    options: EachOptions<TMetadata> & { shallow: true }
  ): void
  <TMetadata extends boolean = true>(
    data: any,
    callback: EachCallback<WalkKey, any, TMetadata>,
    options?: EachOptions<TMetadata> & { root?: false }
  ): void
  <TMetadata extends boolean = true>(
    data: any,
    callback: EachCallback<WalkKey | undefined, any, TMetadata>,
    options: EachOptions<TMetadata>
  ): void
}

export const each: Each = (
  data: any,
  callback: (...args: any[]) => unknown,
  { root = false, descend, shallow = false, metadata }: EachOptions | EachOptions<false> = {}
): void => {
  if (metadata === false) {
    if (shallow === true) {
      const proceed = root ? callback(undefined, data) !== false : true

      if (proceed && isWalkable(data) && (descend === undefined || descend({ key: undefined, value: data }))) {
        if (Array.isArray(data)) {
          data.every((value, key) => callback(key, value) !== false)
        } else {
          Object.keys(data).every((key) => callback(key, data[key]) !== false)
        }
      }
    } else {
      walkArrayValues(data, callback, root, descend)
    }
  } else if (shallow === true) {
    const proceed = root ? callback(undefined, data, '', []) !== false : true

    if (
      proceed &&
      isWalkable(data) &&
      (descend === undefined || descend({ key: undefined, value: data, path: '', segments: [] }))
    ) {
      if (Array.isArray(data)) {
        data.every((value, key) => callback(key, value, createPath('', key, true), [key]) !== false)
      } else {
        Object.keys(data).every((key) => callback(key, data[key], createPath('', key, false), [key]) !== false)
      }
    }
  } else {
    walkArray(data, callback, root, descend)
  }
}
