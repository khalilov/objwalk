import { settings } from './settings'
import { type ObjwalkConfig } from './types'

export const config = ({ paths, trace }: ObjwalkConfig): void => {
  if (paths !== undefined) {
    const { cache } = paths

    if (cache === null || (Number.isSafeInteger(cache) && cache > 0)) {
      settings.paths.cache = cache
    } else {
      throw new RangeError('paths.cache must be null or a positive safe integer')
    }
  }

  if (trace === null) {
    delete settings.trace
  } else if (trace !== undefined) {
    settings.trace = trace
  }
}
