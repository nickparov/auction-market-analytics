import { createClient, type RedisClientType } from 'redis'

export type RedisClient = RedisClientType

export async function connectRedis(url: string): Promise<RedisClient> {
  const client = createClient({ url })
  client.on('error', (error) => {
    console.error('[redis] client error', error)
  })
  await client.connect()
  return client as RedisClient
}
