// Injectable transaction boundary for use cases / application services.
export interface UnitOfWork {
  runInTransaction<T>(work: () => Promise<T>): Promise<T>
}
