export type PathSegment = string | { key: string; index: string }

const arraySegmentRegex = /^(\w+)\[(\d+)\]$/

export const parsePathSegment = (segment: string): PathSegment => {
  const match = segment.match(arraySegmentRegex)

  if (match) {
    const [, key, index] = match

    return { key, index }
  }

  return segment
}
