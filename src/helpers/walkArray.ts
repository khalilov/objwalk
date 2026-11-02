import { type EachCallback, type EachOptions } from '../each'
import { type WalkKey } from '../types'
import { createPath } from './createPath'
import { isWalkable } from './isWalkable'

export const walkArray = (
  value: any,
  callback: EachCallback<WalkKey | undefined>,
  root: boolean,
  descend: EachOptions['descend'],
  path: string = '',
  segments: WalkKey[] = [],
  key?: WalkKey
): boolean => {
  const visit = segments.length > 0 || root
  const walkable = isWalkable(value)
  const childSegments = visit && walkable ? [...segments] : segments
  const proceed = visit
    ? callback(key, value, path, segments) !== false
    : true

  if (
    proceed && walkable &&
    (descend === undefined || descend({ key, value, path, segments: [...childSegments] }))
  ) {
    if (Array.isArray(value)) {
      return value.every((value, key) =>
        walkArray(value, callback, root, descend, createPath(path, key, true), [...childSegments, key], key)
      )
    }

    return Object.keys(value).every((key) =>
      walkArray(value[key], callback, root, descend, createPath(path, key, false), [...childSegments, key], key)
    )
  }

  return proceed
}
