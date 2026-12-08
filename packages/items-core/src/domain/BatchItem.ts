export class BatchItem {
  constructor(
    readonly batchId: string,
    readonly itemId: string,
    readonly occurrences: number,
    readonly wasNew: boolean,
  ) {}
}
