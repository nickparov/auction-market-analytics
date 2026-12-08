import cookieParser from 'cookie-parser'
import express, { type Express, type Router } from 'express'

export type CreateAppOptions = {
  trustProxy: boolean
  itemsRouter: Router
}

export function createApp(options: CreateAppOptions): Express {
  const app = express()
  app.set('trust proxy', options.trustProxy)
  app.use(express.json({ limit: '1mb' }))
  app.use(cookieParser())
  app.get('/health', (_request, response) => {
    response.json({ status: 'ok' })
  })
  app.use(options.itemsRouter)
  return app
}
