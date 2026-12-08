const DEFAULT_SOCKET_PATH = '/ws/chat/'

export function readSocketPath(env: NodeJS.ProcessEnv = process.env): string {
  return env.SOCKET_PATH ?? DEFAULT_SOCKET_PATH
}
