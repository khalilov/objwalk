import { settings, type ObjwalkConfig } from './settings'

export const config = ({ paths: { cache } }: ObjwalkConfig): void => {
  if (cache === null || (Number.isSafeInteger(cache) && cache > 0)) {
    settings.paths.cache = cache
  } else {
    throw new RangeError('paths.cache must be null or a positive safe integer')
  }
}
