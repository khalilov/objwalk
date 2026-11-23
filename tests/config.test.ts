import { afterEach, describe, expect, it, vi } from 'vitest'

import { config, flush, pick, set } from '../src/index'
import { getValueByPath } from '../src/helpers/getValueByPath'

afterEach(() => {
  config({ paths: { cache: 1024 }, trace: null })
  vi.restoreAllMocks()
})

describe('config', () => {
  it('stores settings on the global object', () => {
    config({ paths: { cache: 4096 } })

    expect(globalThis.objwalk).toEqual({ paths: { cache: 4096 } })
  })

  it('traces public operations, preserves cache settings, and can disable tracing', () => {
    const data: { value?: number } = {}
    const trace = vi.fn(() => {
      pick(data, 'value')
    })

    config({ paths: { cache: 4096 } })
    config({ trace })
    expect(set(data, 'value', 7)).toBe(data)
    expect(pick(data, 'value')).toBe(7)
    expect(trace.mock.calls).toHaveLength(2)
    expect(trace).toHaveBeenNthCalledWith(1, { method: 'set', duration: expect.any(Number) })
    expect(trace).toHaveBeenNthCalledWith(2, { method: 'pick', duration: expect.any(Number) })
    expect(globalThis.objwalk?.paths.cache).toBe(4096)

    config({ trace: null })
    flush(data, 'value')
    expect(trace.mock.calls).toHaveLength(2)
  })

  it.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])('rejects an invalid cache limit: %s', (cache) => {
    config({ paths: { cache: 4096 } })

    expect(() => config({ paths: { cache } })).toThrow(RangeError)
    expect(globalThis.objwalk?.paths.cache).toBe(4096)
  })

  it('bypasses warm caches and does not store paths while disabled', () => {
    const source = { warmDisabled: 1, coldDisabled: 2 }
    const match = vi.spyOn(String.prototype, 'match')

    pick(source, 'warmDisabled')
    config({ paths: { cache: null } })
    expect(globalThis.objwalk?.paths.cache).toBeNull()
    match.mockClear()
    expect(pick(source, 'warmDisabled')).toBe(1)
    expect(pick(source, 'warmDisabled')).toBe(1)
    expect(match).toHaveBeenCalledTimes(4)
    match.mockClear()
    expect(pick(source, 'coldDisabled')).toBe(2)
    expect(pick(source, 'coldDisabled')).toBe(2)
    expect(match).toHaveBeenCalledTimes(4)
    config({ paths: { cache: 1024 } })
    match.mockClear()
    expect(pick(source, 'warmDisabled')).toBe(1)
    expect(match).not.toHaveBeenCalled()
    expect(pick(source, 'coldDisabled')).toBe(2)
    expect(match).toHaveBeenCalledTimes(2)
    match.mockClear()
    expect(pick(source, 'coldDisabled')).toBe(2)
    expect(match).not.toHaveBeenCalled()
  })

  it('keeps more than 1024 prepared paths in both caches', () => {
    const source: Record<string, number> = {}
    const match = vi.spyOn(String.prototype, 'match')

    config({ paths: { cache: 4096 } })
    for (let index = 0; index < 2048; index += 1) {
      source[`configured${index}`] = index
      expect(pick(source, `configured${index}`)).toBe(index)
    }
    match.mockClear()
    for (let index = 0; index < 2048; index += 1) {
      expect(pick(source, `configured${index}`)).toBe(index)
    }
    expect(match).not.toHaveBeenCalled()
  })

  it('keeps cached reads when writing or deleting root keys', () => {
    const data = { cachedRead: 1 }
    const match = vi.spyOn(String.prototype, 'match')

    config({ paths: { cache: 1 } })
    expect(pick(data, 'cachedRead')).toBe(1)
    set(data, 'temporary', 2)
    flush(data, 'temporary')

    match.mockClear()
    expect(pick(data, 'cachedRead')).toBe(1)
    expect(match).not.toHaveBeenCalled()
  })

  it('applies a reduced FIFO limit to each cache on insertion', () => {
    const source = { reducedA: 1, reducedB: 2, reducedC: 3 }
    const match = vi.spyOn(String.prototype, 'match')

    config({ paths: { cache: 2 } })
    pick(source, 'reducedA')
    pick(source, 'reducedB')
    pick(source, 'reducedA')
    pick(source, 'reducedC')
    match.mockClear()
    expect(pick(source, 'reducedB')).toBe(2)
    expect(match).not.toHaveBeenCalled()
    expect(pick(source, 'reducedA')).toBe(1)
    expect(match).toHaveBeenCalledTimes(2)
    match.mockClear()
    expect(getValueByPath(source, 'reducedA')).toBe(1)
    expect(match).not.toHaveBeenCalled()
  })
})
