import { settings } from '../settings'
import { type PickOptions } from '../types'
import { getValueByKey } from './getValueByKey'

type PathSegment = string | { key: string; index: string }

const arraySegmentRegex = /^(\w+)\[(\d+)\]$/
const paths = new Map<string, PathSegment[]>()

export const getValueByPath = (
  obj: any,
  path: string,
  options: PickOptions = {}
): any => {
  const { paths: { cache } } = settings
  let segments: PathSegment[] | undefined

  if (path.length > 0) {
    segments = cache === null ? undefined : paths.get(path)
    if (segments === undefined) {
      segments = path.split('.').map((current) => {
        const match = current.match(arraySegmentRegex)

        if (match) {
          const [, key, index] = match

          return { key, index }
        }

        return current
      })
      if (cache !== null) {
        while (paths.size >= cache) {
          paths.delete(paths.keys().next().value!)
        }
        paths.set(path, segments)
      }
    }

    return segments.reduce((result: any, segment) => {
      if (result !== null && result !== undefined) {
        if (typeof segment === 'string') {
          return getValueByKey(result, segment, options)
        } else {
          const { key, index } = segment
          const array = getValueByKey(result, key, options)

          return Array.isArray(array) ? getValueByKey(array, index, options) : undefined
        }
      }

      return undefined
    }, obj)
  }

  return obj
}
