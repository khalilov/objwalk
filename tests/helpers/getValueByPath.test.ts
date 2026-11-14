import { describe, expect, it } from 'vitest'

import { getValueByPath } from '../../src/helpers/getValueByPath'

const data = {
  user: { name: 'Ada' },
  items: [{ id: 'a' }],
  groups: [{ items: [{ id: 'x' }, { id: 'y' }] }],
}

describe('getValueByPath', () => {
  it('returns the root object for an empty path', () => {
    expect(getValueByPath(data, '')).toBe(data)
  })

  it('reads nested object values', () => {
    expect(getValueByPath(data, 'user.name')).toBe('Ada')
  })

  it('reads array index segments', () => {
    const source = { items: [{ id: 'a' }] }

    expect(getValueByPath(source, 'items[0].id')).toBe('a')
    source.items = [{ id: 'b' }]
    expect(getValueByPath(source, 'items[0].id')).toBe('b')
    expect(getValueByPath(data, 'groups[0].items[1].id')).toBe('y')
  })

  it('reads current values after FIFO eviction', () => {
    const source: Record<string, number> = {}

    for (let index = 0; index < 1025; index += 1) {
      source[`cached${index}`] = index
      expect(getValueByPath(source, `cached${index}`)).toBe(index)
    }
    source.cached0 = 42
    expect(getValueByPath(source, 'cached0')).toBe(42)
  })

  it('reads getters on every cached lookup and preserves string indexes', () => {
    let reads = 0
    const source = {
      get child() {
        reads += 1
        return { value: reads }
      },
    }
    const items = Object.assign(['zero', 'one'], { '01': 'literal' })

    expect(getValueByPath(source, 'child.value')).toBe(1)
    expect(getValueByPath(source, 'child.value')).toBe(2)
    expect(getValueByPath({ items }, 'items[01]')).toBe('literal')
  })

  it('returns undefined for missing paths', () => {
    expect(getValueByPath(data, 'items[99].id')).toBeUndefined()
    expect(getValueByPath(data, 'items[0].missing')).toBeUndefined()
  })
})
