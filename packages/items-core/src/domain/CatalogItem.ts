export class CatalogItem {
  constructor(
    readonly id: string,
    readonly name: string,
    readonly normalizedName: string,
    readonly createdAt: Date,
  ) {}
}
