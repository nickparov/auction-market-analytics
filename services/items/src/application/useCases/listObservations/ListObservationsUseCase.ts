import type { CatalogItemRepo } from '@auction-market/items-core'
import { NotFoundError, ValidationError } from '../../../shared/errors/ItemsErrors.js'
import type { AuctionItemRepo } from '@auction-market/items-core'
import type { ListObservationsInput } from './types/ListObservationsInput.js'
import type { ListObservationsOutput } from './types/ListObservationsOutput.js'

const MAX_LIMIT = 500

export class ListObservationsUseCase {
  constructor(
    private readonly catalogItemRepo: CatalogItemRepo,
    private readonly auctionItemRepo: AuctionItemRepo,
  ) {}

  async execute(input: ListObservationsInput): Promise<ListObservationsOutput> {
    const catalogItem = await this.catalogItemRepo.findById(input.catalogItemId)
    if (!catalogItem) {
      throw new NotFoundError('Catalog item not found')
    }

    if (input.offset < 0) {
      throw new ValidationError('offset must be nonnegative')
    }
    if (input.limit < 1 || input.limit > MAX_LIMIT) {
      throw new ValidationError(`limit must be between 1 and ${MAX_LIMIT}`)
    }

    const items = await this.auctionItemRepo.listByCatalogItem({
      catalogItemId: input.catalogItemId,
      offset: input.offset,
      limit: input.limit,
      from: input.from,
      to: input.to,
    })

    return {
      items: items.map((item) => ({
        id: item.id,
        createdAt: item.createdAt.toISOString(),
        ...item.fields,
      })),
      pagination: {
        offset: input.offset,
        limit: input.limit,
        hasMore: items.length === input.limit,
      },
    }
  }
}
