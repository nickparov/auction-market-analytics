import { createContext, useContext, type ReactNode } from 'react'
import type { ItemsRepository } from './ItemsRepository'

const ItemsRepositoryContext = createContext<ItemsRepository | null>(null)

type ItemsRepositoryProviderProps = {
  repository: ItemsRepository
  children: ReactNode
}

export function ItemsRepositoryProvider({ repository, children }: ItemsRepositoryProviderProps) {
  return (
    <ItemsRepositoryContext.Provider value={repository}>{children}</ItemsRepositoryContext.Provider>
  )
}

export function useItemsRepository(): ItemsRepository {
  const repository = useContext(ItemsRepositoryContext)
  if (!repository) {
    throw new Error('useItemsRepository must be used within ItemsRepositoryProvider')
  }
  return repository
}
