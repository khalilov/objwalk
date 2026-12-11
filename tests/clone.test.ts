import { describe, expect, it } from 'vitest'

import { clone } from '../src/clone'
import { equally } from '../src/equally'

describe('clone', () => {
  it('snapshots enumerable data without reading hidden links at any depth', () => {
    const item = { hp: 1 }
    const source = { items: [item] }
    const { items } = source
    const hidden = {
      get: () => {
        throw new Error('hidden link was read')
      },
    }

    Object.defineProperty(source, 'collection', hidden)
    Object.defineProperty(item, 'owner', hidden)
    Object.defineProperty(items, 'extra', hidden)
    Object.defineProperty(item, Symbol(), { ...hidden, enumerable: true })
    Object.assign(item, { root: source })
    items.length = 2

    const snapshot = clone(source, { enumerable: true })

    expect(Object.keys(snapshot)).toEqual(['items'])
    expect(Reflect.ownKeys(snapshot.items[0])).toEqual(['hp', 'root'])
    expect(Reflect.get(snapshot.items[0], 'root')).toBe(snapshot)
    expect(snapshot.items).toHaveLength(2)
    expect(1 in snapshot.items).toBe(false)
    expect(equally(snapshot, source, { enumerable: true })).toBe(true)
    item.hp = 2
    expect(equally(snapshot, source, { enumerable: true })).toBe(false)
  })

  it('returns primitives as is', () => {
    expect(clone(1)).toBe(1)
    expect(clone('a')).toBe('a')
    expect(clone(null)).toBe(null)
    expect(clone(undefined)).toBe(undefined)
  })

  it('deeply clones nested objects and arrays', () => {
    const source = { a: { b: [1, 2] }, c: [{ d: 3 }] }
    const result = clone(source)

    expect(result).not.toBe(source)
    expect(result.a).not.toBe(source.a)
    expect(result.a.b).not.toBe(source.a.b)
    expect(result).toStrictEqual(source)
  })

  it('clones Date and RegExp', () => {
    const date = new Date('2026-01-01')
    const regExp = /ab+/g

    const clonedDate = clone(date)
    const clonedRegExp = clone(regExp)

    expect(clonedDate).not.toBe(date)
    expect(clonedDate.getTime()).toBe(date.getTime())
    expect(clonedRegExp).not.toBe(regExp)
    expect(clonedRegExp.source).toBe(regExp.source)
    expect(clonedRegExp.flags).toBe(regExp.flags)
  })

  it('handles circular references', () => {
    const source: Record<string, unknown> = { name: 'x' }
    source.self = source

    const result = clone(source)

    expect(result).not.toBe(source)
    expect(result.self).toBe(result)
    expect(result).toStrictEqual(source)
  })

  it('clones symbol keys', () => {
    const sym = Symbol('k')
    const source = { [sym]: 1 }

    const result = clone(source)

    expect(result).not.toBe(source)
    expect(result[sym]).toBe(1)
  })
})
