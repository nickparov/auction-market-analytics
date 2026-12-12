import { Router, type NextFunction, type Request, type RequestHandler, type Response } from 'express'
import multer from 'multer'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  GenerateAnalyticsReportUseCase,
  GetAnalyticsReportUseCase,
  LookupAnalyticsReportUseCase,
} from '../../application/useCases/analyticsReports/index.js'
import {
  DeleteBatchController,
  DeleteBatchPresenter,
  DeleteBatchUseCase,
} from '../../application/useCases/deleteBatch/index.js'
import {
  GetBatchController,
  GetBatchPresenter,
  GetBatchUseCase,
} from '../../application/useCases/getBatch/index.js'
import {
  ListBatchesController,
  ListBatchesPresenter,
  ListBatchesUseCase,
} from '../../application/useCases/listBatches/index.js'
import {
  ListObservationsController,
  ListObservationsPresenter,
  ListObservationsUseCase,
} from '../../application/useCases/listObservations/index.js'
import {
  GetRandomItemController,
  GetRandomItemPresenter,
  GetRandomItemUseCase,
} from '../../application/useCases/getRandomItem/index.js'
import {
  SearchItemsController,
  SearchItemsPresenter,
  SearchItemsUseCase,
} from '../../application/useCases/searchItems/index.js'
import {
  UploadBatchController,
  UploadBatchPresenter,
  UploadBatchUseCase,
} from '../../application/useCases/uploadBatch/index.js'
import type { AuthenticatedRequest } from '@auction-market/auth-tools'
import { forwardError } from '../../shared/http/forwardError.js'
import { ValidationError } from '../../shared/errors/ItemsErrors.js'

export type ItemsRouteUseCases = {
  uploadBatch: UploadBatchUseCase
  listBatches: ListBatchesUseCase
  getBatch: GetBatchUseCase
  deleteBatch: DeleteBatchUseCase
  searchItems: SearchItemsUseCase
  getRandomItem: GetRandomItemUseCase
  listObservations: ListObservationsUseCase
  lookupAnalyticsReport: LookupAnalyticsReportUseCase
  generateAnalyticsReport: GenerateAnalyticsReportUseCase
  getAnalyticsReport: GetAnalyticsReportUseCase
}

function parsePeriod(fromRaw: unknown, toRaw: unknown): { from: Date; to: Date } {
  if (typeof fromRaw !== 'string' || typeof toRaw !== 'string') {
    throw new ValidationError('from and to are required ISO timestamps')
  }
  const from = new Date(fromRaw)
  const to = new Date(toRaw)
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    throw new ValidationError('from and to must be valid ISO timestamps')
  }
  if (from.getTime() > to.getTime()) {
    throw new ValidationError('from must be before to')
  }
  return { from, to }
}

// Single service router: batch upload/CRUD, catalog search, observations, analytics reports.
export function createItemsRoutes(
  useCases: ItemsRouteUseCases,
  options: {
    requireAuth: RequestHandler
    uploadDir: string
    maxUploadBytes: number
  },
): Router {
  const router = Router()
  const upload = multer({
    storage: multer.diskStorage({
      destination: options.uploadDir,
      filename: (_request, file, callback) => {
        callback(null, `${randomUUID()}${path.extname(file.originalname) || '.json'}`)
      },
    }),
    limits: { fileSize: options.maxUploadBytes },
    fileFilter: (_request, file, callback) => {
      if (!file.originalname.toLowerCase().endsWith('.json')) {
        callback(new Error('Only .json files are accepted'))
        return
      }
      callback(null, true)
    },
  })

  const requireAuth = options.requireAuth
  const uploadController = new UploadBatchController()
  const uploadPresenter = new UploadBatchPresenter()
  const listBatchesController = new ListBatchesController()
  const listBatchesPresenter = new ListBatchesPresenter()
  const getBatchController = new GetBatchController()
  const getBatchPresenter = new GetBatchPresenter()
  const deleteBatchController = new DeleteBatchController()
  const deleteBatchPresenter = new DeleteBatchPresenter()
  const searchController = new SearchItemsController()
  const searchPresenter = new SearchItemsPresenter()
  const randomItemController = new GetRandomItemController()
  const randomItemPresenter = new GetRandomItemPresenter()
  const observationsController = new ListObservationsController()
  const observationsPresenter = new ListObservationsPresenter()

  router.post('/v1/item-batches', requireAuth, upload.single('file'), (request, response) => {
    void (async () => {
      try {
        const input = uploadController.toInput(request)
        const output = await useCases.uploadBatch.execute(input)
        uploadPresenter.present(response, output)
      } catch (error) {
        forwardError(response, error)
      }
    })()
  })

  router.get('/v1/item-batches', requireAuth, (request, response) => {
    void (async () => {
      try {
        const input = listBatchesController.toInput(request)
        const output = await useCases.listBatches.execute(input)
        listBatchesPresenter.present(response, output)
      } catch (error) {
        forwardError(response, error)
      }
    })()
  })

  router.get('/v1/item-batches/:id', requireAuth, (request, response) => {
    void (async () => {
      try {
        const input = getBatchController.toInput(request)
        const output = await useCases.getBatch.execute(input)
        getBatchPresenter.present(response, output)
      } catch (error) {
        forwardError(response, error)
      }
    })()
  })

  router.delete('/v1/item-batches/:id', requireAuth, (request, response) => {
    void (async () => {
      try {
        const input = deleteBatchController.toInput(request)
        await useCases.deleteBatch.execute(input)
        deleteBatchPresenter.present(response)
      } catch (error) {
        forwardError(response, error)
      }
    })()
  })

  router.get('/v1/analytics-reports', requireAuth, (request, response) => {
    void (async () => {
      try {
        const catalogItemId =
          typeof request.query.catalogItemId === 'string' ? request.query.catalogItemId.trim() : ''
        if (!catalogItemId) {
          throw new ValidationError('catalogItemId is required')
        }
        const { from, to } = parsePeriod(request.query.from, request.query.to)
        const output = await useCases.lookupAnalyticsReport.execute({
          catalogItemId,
          from,
          to,
        })
        response.status(200).json(output)
      } catch (error) {
        forwardError(response, error)
      }
    })()
  })

  router.post('/v1/analytics-reports', requireAuth, (request, response) => {
    void (async () => {
      try {
        const userId = (request as AuthenticatedRequest).userId
        const catalogItemId =
          typeof request.body?.catalogItemId === 'string' ? request.body.catalogItemId.trim() : ''
        if (!catalogItemId) {
          throw new ValidationError('catalogItemId is required')
        }
        const { from, to } = parsePeriod(request.body?.from, request.body?.to)
        const output = await useCases.generateAnalyticsReport.execute({
          userId,
          catalogItemId,
          from,
          to,
        })
        const statusCode = output.status === 'completed' ? 200 : 202
        response.status(statusCode).json(output)
      } catch (error) {
        forwardError(response, error)
      }
    })()
  })

  router.get('/v1/analytics-reports/:id', requireAuth, (request, response) => {
    void (async () => {
      try {
        const output = await useCases.getAnalyticsReport.execute(String(request.params.id))
        response.status(200).json(output)
      } catch (error) {
        forwardError(response, error)
      }
    })()
  })

  router.post('/v1/items/search', requireAuth, (request, response) => {
    void (async () => {
      try {
        const input = searchController.toInput(request)
        const output = await useCases.searchItems.execute(input)
        searchPresenter.present(response, output)
      } catch (error) {
        forwardError(response, error)
      }
    })()
  })

  router.get('/v1/items/random', requireAuth, (_request, response) => {
    void (async () => {
      try {
        randomItemController.toInput()
        const output = await useCases.getRandomItem.execute()
        randomItemPresenter.present(response, output)
      } catch (error) {
        forwardError(response, error)
      }
    })()
  })

  router.get('/v1/items/:id', requireAuth, (request, response) => {
    void (async () => {
      try {
        const input = observationsController.toInput(request)
        const output = await useCases.listObservations.execute(input)
        observationsPresenter.present(response, output)
      } catch (error) {
        forwardError(response, error)
      }
    })()
  })

  router.use((error: unknown, _request: Request, response: Response, next: NextFunction) => {
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      response.status(413).json({ error: 'Payload too large' })
      return
    }
    if (error instanceof Error && error.message === 'Only .json files are accepted') {
      response.status(415).json({ error: error.message })
      return
    }
    next(error)
  })

  return router
}
