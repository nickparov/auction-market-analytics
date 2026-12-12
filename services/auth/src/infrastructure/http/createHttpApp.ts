import cookieParser from 'cookie-parser'
import express, { type Express, type Router } from 'express'

export interface HttpAppOptions {
  readonly authRouter: Router
  readonly internalAuthRouter: Router
  readonly trustProxy: boolean
}

export function createHttpApp(options: HttpAppOptions): Express {
  const app = express()

  app.set('trust proxy', options.trustProxy)
  app.use(express.json())
  app.use(cookieParser())

  app.get('/health', (_request, response) => {
    response.json({ status: 'ok' })
  })
  app.use(options.authRouter)
  app.use(options.internalAuthRouter)

  return app
}
