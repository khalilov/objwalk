import { type EachCallback, type EachOptions } from '../each'
import { type WalkKey } from '../types'
import { isWalkable } from './isWalkable'

export const walkArrayValues = (
  value: any,
  callback: EachCallback<WalkKey | undefined, any, false>,
  root: boolean,
  descend: EachOptions<false>['descend'],
  key?: WalkKey
): boolean => {
  const proceed = key !== undefined || root ? callback(key, value) !== false : true

  if (
    proceed && isWalkable(value) &&
    (descend === undefined || descend({ key, value }))
  ) {
    if (Array.isArray(value)) {
      return value.every((value, key) => walkArrayValues(value, callback, root, descend, key))
    }

    return Object.keys(value).every((key) => walkArrayValues(value[key], callback, root, descend, key))
  }

  return proceed
}
