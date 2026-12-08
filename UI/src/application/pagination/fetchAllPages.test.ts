import { describe, expect, it, vi } from 'vitest'
import { fetchAllPages } from './fetchAllPages'

describe('fetchAllPages', () => {
  it('stops when hasMore is false', async () => {
    const fetchPage = vi
      .fn()
      .mockResolvedValueOnce({ items: [1, 2], hasMore: true })
      .mockResolvedValueOnce({ items: [3], hasMore: false })

    const collected: number[][] = []
    const result = await fetchAllPages(fetchPage, {
      pageSize: 2,
      isCancelled: () => false,
      onPage: (items) => collected.push(items as number[]),
    })

    expect(result).toEqual([1, 2, 3])
    expect(fetchPage).toHaveBeenCalledTimes(2)
    expect(collected.at(-1)).toEqual([1, 2, 3])
  })

  it('stops immediately when cancelled', async () => {
    const fetchPage = vi.fn()
    const result = await fetchAllPages(fetchPage, {
      pageSize: 10,
      isCancelled: () => true,
      onPage: () => undefined,
    })
    expect(result).toEqual([])
    expect(fetchPage).not.toHaveBeenCalled()
  })
})
