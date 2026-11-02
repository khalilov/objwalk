import { settings } from './settings'
import { getValueByKey } from './helpers/getValueByKey'
import { getValueByPath } from './helpers/getValueByPath'
import { parsePathSelection, type PathSelection } from './helpers/parsePathSelection'
import { type PickOptions } from './types'

export type ObjwalkObject = Record<string, any>

const selections = new Map<string, PathSelection>()

export const pick = (
  data: ObjwalkObject = {},
  path: string = '',
  options: PickOptions = {}
): any => {
  const { paths: { cache } } = settings
  let selection = cache === null ? undefined : selections.get(path)
  let value: any
  let keys: PathSelection['keys']

  if (selection === undefined) {
    selection = parsePathSelection(path)
    if (cache !== null) {
      while (selections.size >= cache) {
        selections.delete(selections.keys().next().value!)
      }
      selections.set(path, selection)
    }
  }

  ;({ keys } = selection)
  value = getValueByPath(data, selection.cleanPath, options)

  if (keys.length === 0 && keys !== 'all') {
    return value
  }

  if (keys === 'all') {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return Object.keys(value).filter((key) => !options.ignore?.includes(key))
    }

    return []
  }

  if (value && typeof value === 'object') {
    if (keys.length === 1) {
      return getValueByKey(value, keys[0], options)
    }

    return keys.reduce(
      (result, key) => ({
        ...result,
        [key]: getValueByKey(value, key, options),
      }),
      {}
    )
  }

  return undefined
}
