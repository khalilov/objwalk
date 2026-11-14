import { describe, expect, it, vi } from 'vitest'

import { clone, set } from '../src/index'

describe('set', () => {
  it('sets a nested object value and returns the same object', () => {
    const data = {}
    const result = set(data, 'user.name', 'Ada')

    expect(result).toBe(data)
    expect(result).toEqual({ user: { name: 'Ada' } })
  })

  it('sets an array item by index', () => {
    const data = {}

    set(data, 'items[0].title', 'First')

    expect(data).toEqual({ items: [{ title: 'First' }] })
  })

  it('expands arrays when setting a later index', () => {
    const data = {}

    set(data, 'items[1].name', 'second')

    expect(data).toEqual({ items: [, { name: 'second' }] })
  })

  it('overwrites a non-object intermediate value', () => {
    const data = { user: 'Ada' as any }

    set(data, 'user.name', 'Ada')

    expect(data).toEqual({ user: { name: 'Ada' } })
  })

  it('replaces an existing non-array value when an array segment is needed', () => {
    const data = { items: {} as any }

    set(data, 'items[0].id', 'a')

    expect(data).toEqual({ items: [{ id: 'a' }] })
  })
})

describe('strict set', () => {
  it('creates missing objects and sparse arrays and preserves existing references', () => {
    const group = {}
    const data = { group }

    expect(set(data, 'group.items[02].name', 'Ada', { strict: true })).toBe(data)
    expect(data.group).toBe(group)
    expect(group).toEqual({ items: [, , { name: 'Ada' }] })
  })

  it.each([
    [{ user: undefined }, 'user.name'],
    [{ items: [null] }, 'items[0].name'],
    [{ items: {} }, 'items[0]'],
    [{}, 'new.items[2].constructor.prototype.polluted'],
    [{}, 'new.__proto__[0]'],
    [{}, 'new.items[4294967295]'],
  ])('rejects invalid paths without writing to %j (%s)', (data, path) => {
    const before = clone(data)

    expect(() => set(data, path, 1, { strict: true })).toThrow()
    expect(data).toStrictEqual(before)
  })

  it('rejects inherited keys and indexes without changing the prototype or array length', () => {
    const inherited = { name: 'Ada' }
    const items: unknown[] = []
    const data = Object.assign(Object.create({ inherited }), { items })

    Object.setPrototypeOf(items, { 2: inherited })

    expect(() => set(data, 'inherited.name', 'new', { strict: true })).toThrow(TypeError)
    expect(() => set(data, 'items[2]', 'new', { strict: true })).toThrow(TypeError)
    expect(inherited.name).toBe('Ada')
    expect(items).toHaveLength(0)
    expect(Object.hasOwn(items, '2')).toBe(false)
  })

  it('rejects accessors without invoking their getters or setters', () => {
    const getter = vi.fn(() => ({}))
    const setter = vi.fn()
    const data = Object.defineProperty({}, 'user', { get: getter, set: setter })

    expect(() => set(data, 'user.name', 'Ada', { strict: true })).toThrow(TypeError)
    expect(() => set(data, 'user', 'Ada', { strict: true })).toThrow(TypeError)
    expect(getter).not.toHaveBeenCalled()
    expect(setter).not.toHaveBeenCalled()
  })

  it('leaves a locked array intact when a new branch cannot be attached', () => {
    const items: unknown[] = []

    Object.defineProperty(items, 'length', { writable: false })

    expect(() => set({ items }, 'items[2].name', 'Ada', { strict: true })).toThrow(TypeError)
    expect(items).toEqual([])
  })
})

it('keeps legacy empty keys and normalizes zero-padded write indexes', () => {
  const items = Object.assign(['zero', 'one'], { '01': 'literal' })
  const data = { items }

  set(data, '', 'empty key')
  set(data, 'items[01]', 'updated')

  expect(Object.getOwnPropertyDescriptor(data, '')?.value).toBe('empty key')
  expect(items[1]).toBe('updated')
  expect(items['01']).toBe('literal')
})
