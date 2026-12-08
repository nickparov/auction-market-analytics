const SHUTDOWN_SIGNALS: NodeJS.Signals[] = ['SIGINT', 'SIGTERM']

export type ShutdownCloser = () => Promise<void>

/**
 * Runs the closers in the given order on SIGINT / SIGTERM, then exits.
 */
export function registerGracefulShutdown(closers: ShutdownCloser[]): void {
  for (const signal of SHUTDOWN_SIGNALS) {
    process.once(signal, () => {
      void shutDown(signal, closers)
    })
  }
}

async function shutDown(signal: NodeJS.Signals, closers: ShutdownCloser[]): Promise<void> {
  console.log(`received ${signal} — shutting down`)

  try {
    for (const close of closers) {
      await close()
    }

    console.log('shutdown complete')
    process.exit(0)
  } catch (error: unknown) {
    console.error('shutdown failed', error)
    process.exit(1)
  }
}
