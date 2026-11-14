import { parsePath } from './helpers/parsePath'
import { type IsOptions, type ValueType } from './types'

export const is = (data: unknown, path: string, type: ValueType, { onMismatch }: IsOptions = {}): boolean => {
  const segments = path.length > 0 ? parsePath(path) : []
  let value = data
  let found = true
  let actual: ValueType | 'missing'

  for (const segment of segments) {
    const key = typeof segment === 'string' ? segment : segment.key
    const parent = Object(value)

    if (value !== null && value !== undefined && key in parent) {
      value = parent[key]

      if (typeof segment === 'object') {
        const { index } = segment

        if (Array.isArray(value) && index in value) {
          value = Reflect.get(value, index)
        } else {
          found = false
          break
        }
      }
    } else {
      found = false
      break
    }
  }

  if (found) {
    actual = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value
  } else {
    actual = 'missing'
  }

  if (actual === type) {
    return true
  }

  onMismatch?.({
    path,
    expected: type,
    actual,
    reason: actual === 'missing' || actual === 'undefined' ? actual : 'type-mismatch',
  })
  return false
}
