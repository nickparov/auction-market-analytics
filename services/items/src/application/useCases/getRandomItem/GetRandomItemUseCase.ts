import type { CatalogItemRepo } from '@auction-market/items-core'
import type { GetRandomItemOutput } from './types/GetRandomItemOutput.js'

export class GetRandomItemUseCase {
  constructor(private readonly catalogItemRepo: CatalogItemRepo) {}

  async execute(): Promise<GetRandomItemOutput> {
    const item = await this.catalogItemRepo.findRandom()
    if (!item) {
      return { item: null }
    }

    return {
      item: {
        id: item.id,
        name: item.name,
      },
    }
  }
}
