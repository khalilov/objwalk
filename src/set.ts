import { parsePathSegment } from './helpers/parsePathSegment'
import { setStrict } from './helpers/setStrict'
import { type SetOptions } from './types'

export type ObjwalkObject = Record<string, any>

export const set = (
  data: ObjwalkObject = {},
  path: string,
  value: any,
  { strict = false }: SetOptions = {}
): ObjwalkObject => {
  const segments = path.split('.')
  let current = data

  if (strict) {
    setStrict(data, segments.map(parsePathSegment), value)
    return data
  }

  for (let i = 0; i < segments.length; i++) {
    const segment = parsePathSegment(segments[i])
    const isLastKey = i === segments.length - 1

    if (typeof segment === 'string') {
      if (isLastKey) {
        current[segment] = value
      } else {
        if (Boolean(current[segment]) === false || typeof current[segment] !== 'object') {
          current[segment] = {}
        }

        current = current[segment]
      }
    } else {
      const { key, index } = segment
      const arrayIndex = parseInt(index, 10)

      if (Boolean(current[key]) === false || Array.isArray(current[key]) === false) {
        current[key] = []
      }

      if (arrayIndex >= current[key].length) {
        current[key].length = arrayIndex + 1
      }

      if (isLastKey) {
        current[key][arrayIndex] = value
      } else {
        if (current[key][arrayIndex] === undefined) {
          current[key][arrayIndex] = {}
        }

        current = current[key][arrayIndex]
      }
    }
  }

  return data
}
