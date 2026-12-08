export type ListObservationsOutput = {
  items: Array<Record<string, unknown> & { id: string; createdAt: string }>
  pagination: {
    offset: number
    limit: number
    hasMore: boolean
  }
}
