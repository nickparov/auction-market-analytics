import { describe, expect, it, vi } from 'vitest'
import { ValidationError } from '../../../shared/errors/ItemsErrors.js'
import type { CatalogItem, CatalogItemRepo } from '@auction-market/items-core'
import { SearchItemsUseCase } from './SearchItemsUseCase.js'

function catalogItem(partial: Partial<CatalogItem> & Pick<CatalogItem, 'id' | 'name'>): CatalogItem {
  return {
    normalizedName: partial.normalizedName ?? partial.name.toLocaleLowerCase('en-US'),
    createdAt: partial.createdAt ?? new Date('2024-01-01T00:00:00.000Z'),
    ...partial,
  }
}

describe('SearchItemsUseCase', () => {
  it('rejects short queries', async () => {
    const repository = {
      searchByNormalizedSubstring: async () => [],
    } as unknown as CatalogItemRepo

    await expect(new SearchItemsUseCase(repository).execute({ query: 'a' })).rejects.toBeInstanceOf(
      ValidationError,
    )
  })

  it('searches normalized substring matches mid-name', async () => {
    const match = catalogItem({
      id: '1',
      name: 'Саронистовая руда',
      normalizedName: 'саронистовая руда',
    })
    const searchByNormalizedSubstring = vi.fn(async () => [match])
    const repository = { searchByNormalizedSubstring } as unknown as CatalogItemRepo

    const output = await new SearchItemsUseCase(repository).execute({ query: 'руда' })

    expect(searchByNormalizedSubstring).toHaveBeenCalledWith('руда', 20)
    expect(output.items).toEqual([{ id: '1', name: 'Саронистовая руда' }])
  })
})
