import { settings } from '../settings'
import { parsePathSegment, type PathSegment } from './parsePathSegment'

const paths = new Map<string, PathSegment[]>()

export const parsePath = (path: string): readonly PathSegment[] => {
  const {
    paths: { cache },
  } = settings
  let segments = cache === null ? undefined : paths.get(path)

  if (segments === undefined) {
    segments = path.split('.').map(parsePathSegment)
    if (cache !== null) {
      while (paths.size >= cache) {
        paths.delete(paths.keys().next().value! as string)
      }
      paths.set(path, segments)
    }
  }

  return segments
}
