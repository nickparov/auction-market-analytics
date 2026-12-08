import { describe, expect, it } from 'vitest'
import { clampPage, offsetForPage } from './batchPagination'

describe('batchPagination', () => {
  it('maps pages to offsets', () => {
    expect(offsetForPage(1, 10)).toBe(0)
    expect(offsetForPage(2, 10)).toBe(10)
    expect(offsetForPage(4, 10)).toBe(30)
  })

  it('clamps invalid pages after deletion', () => {
    expect(clampPage(5, 3)).toBe(3)
    expect(clampPage(0, 3)).toBe(1)
  })
})
