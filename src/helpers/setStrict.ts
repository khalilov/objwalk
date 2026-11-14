import { type PathSegment } from './parsePathSegment'

type WriteStep = { key: string; array: boolean }
type Attachment = { parent: object; key: string; value: object }

const unsafeKeys = new Set(['__proto__', 'constructor', 'prototype'])

export const setStrict = (data: object, segments: readonly PathSegment[], value: unknown): void => {
  const steps: WriteStep[] = []
  let current = data
  let attachment: Attachment | undefined

  for (const segment of segments) {
    if (typeof segment === 'string') {
      steps.push({ key: segment, array: false })
    } else {
      const { key, index } = segment
      const arrayIndex = Number(index)

      if (arrayIndex > 4294967294) {
        throw new RangeError(`Invalid array index: ${index}`)
      }

      steps.push({ key, array: true }, { key: String(arrayIndex), array: false })
    }
  }

  for (let i = 0; i < steps.length; i++) {
    const { key, array } = steps[i]
    const descriptor = Object.getOwnPropertyDescriptor(current, key)
    const last = i === steps.length - 1

    if (unsafeKeys.has(key) || (Array.isArray(current) && key === 'length')) {
      throw new TypeError(`Unsafe path key: ${key}`)
    }

    if (descriptor === undefined && key in current) {
      throw new TypeError(`Inherited path key: ${key}`)
    }

    if (descriptor !== undefined && Object.hasOwn(descriptor, 'value') === false) {
      throw new TypeError(`Accessor path key: ${key}`)
    }

    if (last) {
      if (descriptor === undefined) {
        Object.defineProperty(current, key, { value, writable: true, enumerable: true, configurable: true })
      } else if (descriptor.writable) {
        Object.defineProperty(current, key, { value })
      } else {
        throw new TypeError(`Read-only path key: ${key}`)
      }
    } else if (descriptor === undefined) {
      const next = array ? [] : {}

      // Keep new containers detached until the entire path has been checked.
      if (attachment === undefined) {
        attachment = { parent: current, key, value: next }
      } else {
        Object.defineProperty(current, key, { value: next, writable: true, enumerable: true, configurable: true })
      }

      current = next
    } else {
      const { value } = descriptor

      if (value !== null && typeof value === 'object' && (array === false || Array.isArray(value))) {
        current = value
      } else {
        throw new TypeError(`Incompatible path key: ${key}`)
      }
    }
  }

  if (attachment !== undefined) {
    const { parent, key, value } = attachment

    Object.defineProperty(parent, key, { value, writable: true, enumerable: true, configurable: true })
  }
}
