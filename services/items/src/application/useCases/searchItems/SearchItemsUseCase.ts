import { ValidationError } from '../../../shared/errors/ItemsErrors.js'
import { normalizeItemName } from '@auction-market/items-core'
import type { CatalogItemRepo } from '@auction-market/items-core'
import type { SearchItemsInput } from './types/SearchItemsInput.js'
import type { SearchItemsOutput } from './types/SearchItemsOutput.js'

const MIN_QUERY_LENGTH = 2
const MAX_RESULTS = 20

export class SearchItemsUseCase {
  constructor(private readonly catalogItemRepo: CatalogItemRepo) {}

  async execute(input: SearchItemsInput): Promise<SearchItemsOutput> {
    const trimmed = input.query.trim()
    if (trimmed.length < MIN_QUERY_LENGTH) {
      throw new ValidationError(`query must be at least ${MIN_QUERY_LENGTH} characters`)
    }

    const limit = Math.min(Math.max(input.limit ?? MAX_RESULTS, 1), MAX_RESULTS)
    const items = await this.catalogItemRepo.searchByNormalizedSubstring(
      normalizeItemName(trimmed),
      limit,
    )

    return {
      items: items.map((item) => ({
        id: item.id,
        name: item.name,
      })),
    }
  }
}
