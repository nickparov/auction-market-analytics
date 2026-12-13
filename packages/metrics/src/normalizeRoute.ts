// Prefer Express route templates; fall back to a low-cardinality path scrub for plain HTTP.
export function normalizeRoute(path: string, routePath?: string): string {
  if (routePath && routePath.length > 0) {
    return routePath
  }
  if (!path || path === '/') {
    return path || '/'
  }
  return path
    .split('?')[0]!
    .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/gi, '/:id')
    .replace(/\/[a-f0-9]{24}/gi, '/:id')
    .replace(/\/\d+/g, '/:id')
}
