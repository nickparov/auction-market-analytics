import cookieParser from 'cookie-parser'
import express, { type Express, type Router } from 'express'
import {
  createServiceMetrics,
  mountExpressMetrics,
} from '@auction-market/metrics'

const SERVICE_NAME = 'auth'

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

  const metrics = createServiceMetrics(SERVICE_NAME)
  mountExpressMetrics(app, metrics, SERVICE_NAME)

  app.get('/health', (_request, response) => {
    response.json({ status: 'ok' })
  })
  app.use(options.authRouter)
  app.use(options.internalAuthRouter)

  return app
}
