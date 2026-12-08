export function offsetForPage(page: number, pageSize: number): number {
  return (page - 1) * pageSize
}

export function clampPage(page: number, totalPages: number): number {
  if (totalPages <= 0) {
    return 1
  }
  return Math.min(Math.max(page, 1), totalPages)
}
