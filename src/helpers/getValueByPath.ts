import { type PickOptions } from '../types'
import { getValueByKey } from './getValueByKey'
import { parsePath } from './parsePath'

export const getValueByPath = (obj: any, path: string, options: PickOptions = {}): any => {
  if (path.length > 0) {
    return parsePath(path).reduce((result: any, segment) => {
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
