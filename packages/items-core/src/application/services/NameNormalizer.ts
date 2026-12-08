export function normalizeItemName(name: string): string {
  return name.trim().toLocaleLowerCase('en-US').replace(/\s+/g, ' ')
}
