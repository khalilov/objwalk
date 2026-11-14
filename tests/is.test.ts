import { describe, expect, it, vi } from 'vitest'

import { is } from '../src/index'

describe('is', () => {
  it('distinguishes missing paths, explicit undefined and incompatible types', () => {
    const data = { items: [, undefined, 'private value'] }
    const onMismatch = vi.fn()

    expect(is(data, 'items[0]', 'undefined', { onMismatch })).toBe(false)
    expect(is(data, 'items[1]', 'string', { onMismatch })).toBe(false)
    expect(is(data, 'items[2]', 'number', { onMismatch })).toBe(false)
    expect(is(data, 'items[1]', 'undefined', { onMismatch })).toBe(true)
    expect(onMismatch.mock.calls).toEqual([
      [{ path: 'items[0]', expected: 'undefined', actual: 'missing', reason: 'missing' }],
      [{ path: 'items[1]', expected: 'string', actual: 'undefined', reason: 'undefined' }],
      [{ path: 'items[2]', expected: 'number', actual: 'string', reason: 'type-mismatch' }],
    ])
  })

  it('classifies root values and preserves read-path indexes', () => {
    const items = Object.assign([1, 2], { '01': null })

    expect(is(items, '', 'array')).toBe(true)
    expect(is(items, '', 'object')).toBe(false)
    expect(is({ items }, 'items[01]', 'null')).toBe(true)
    expect(is({ items }, 'items[1]', 'number')).toBe(true)
    expect(is({ items: { 0: undefined } }, 'items[0]', 'undefined')).toBe(false)
  })
})
