import { each } from './each'
import { getValueByPath } from './helpers/getValueByPath'
import { getValueByKey } from './helpers/getValueByKey'
import { parsePathSegment } from './helpers/parsePathSegment'
import { type ObjwalkObject } from './types'

export const flush = (data: ObjwalkObject = {}, path: string | string[]): ObjwalkObject => {
  const paths = Array.isArray(path) ? path : [path]

  each(paths, (_key, path: string) => {
    if (path.length > 0) {
      const separator = path.lastIndexOf('.')
      const segment = parsePathSegment(path.slice(separator + 1))
      let parent = getValueByPath(data, path.slice(0, Math.max(0, separator)), { inherited: false })
      let lastKey: string

      if (typeof segment === 'string') {
        lastKey = segment
      } else {
        const { key, index } = segment
        const array = getValueByKey(parent, key, { inherited: false })

        parent = Array.isArray(array) ? array : undefined
        lastKey = index
      }

      if (parent !== null && typeof parent === 'object' && Object.hasOwn(parent, lastKey)) {
        delete parent[lastKey]
      }
    }
  })

  return data
}
