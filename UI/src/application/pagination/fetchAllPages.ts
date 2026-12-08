export type PageResult<T> = {
  items: T[]
  hasMore: boolean
}

/**
 * Progressively loads pages until hasMore is false or cancelled.
 */
export async function fetchAllPages<T>(
  fetchPage: (offset: number) => Promise<PageResult<T>>,
  options: {
    pageSize: number
    isCancelled: () => boolean
    onPage: (items: T[]) => void
  },
): Promise<T[]> {
  const collected: T[] = []
  let offset = 0
  let hasMore = true

  while (hasMore && !options.isCancelled()) {
    const page = await fetchPage(offset)
    collected.push(...page.items)
    options.onPage([...collected])
    hasMore = page.hasMore
    offset += page.items.length
    if (page.items.length === 0) {
      break
    }
  }

  return collected
}
