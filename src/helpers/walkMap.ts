import { type MapCallback, type MapOptions } from '../map'
import { type WalkKey } from '../types'
import { createPath } from './createPath'
import { isPlainObject } from './isPlainObject'

export const walkMap = (
  value: any,
  callback: MapCallback<any>,
  descend: MapOptions['descend'],
  path: string = '',
  segments: WalkKey[] = [],
  key?: WalkKey
): any => {
  const root = key === undefined
  let mapped = root ? (Array.isArray(value) ? [] : {}) : value

  if (
    (root || Array.isArray(value) || isPlainObject(value)) &&
    (descend === undefined || descend({ key, value, path, segments: [...segments] }))
  ) {
    mapped = Array.isArray(value) ? Array(value.length) : {}
    if (Array.isArray(value)) {
      value.every((value, key) => {
        const result = walkMap(value, callback, descend, createPath(path, key, true), [...segments, key], key)

        Object.defineProperty(mapped, key, {
          value: result,
          writable: true,
          enumerable: true,
          configurable: true,
        })

        return true
      })
    } else {
      Object.keys(value).every((key) => {
        const result = walkMap(value[key], callback, descend, createPath(path, key, false), [...segments, key], key)

        Object.defineProperty(mapped, key, {
          value: result,
          writable: true,
          enumerable: true,
          configurable: true,
        })

        return true
      })
    }
  }

  return key !== undefined ? callback(key, mapped, path) : mapped
}
