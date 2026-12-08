const DEFAULT_LISTEN_PORT = 3000

export function readListenPort(): number {
  const rawPort = process.env.PORT

  if (rawPort === undefined) {
    return DEFAULT_LISTEN_PORT
  }

  const parsedPort = Number.parseInt(rawPort, 10)

  if (Number.isNaN(parsedPort)) {
    throw new Error(`PORT must be a number, received: ${rawPort}`)
  }

  return parsedPort
}
