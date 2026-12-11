import { deepEqual } from './deepEqual'
import { type EnumerableOptions } from './types'
import { getValueByPath } from './helpers/getValueByPath'

export const equally = (a: unknown, b: unknown, pathsOrOptions?: string[] | EnumerableOptions): boolean => {
  if (Array.isArray(pathsOrOptions)) {
    return pathsOrOptions.every((path) => equally(getValueByPath(a, path), getValueByPath(b, path)))
  }

  return deepEqual(a, b, new WeakMap<object, WeakSet<object>>(), pathsOrOptions?.enumerable)
}
