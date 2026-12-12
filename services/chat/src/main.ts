import 'dotenv/config'
import { JoinChat } from './application/useCases/joinChat/index.js'
import { LeaveChat } from './application/useCases/leaveChat/index.js'
import { PostMessage } from './application/useCases/postMessage/index.js'
import { MessagesCreatorService } from './application/services/MessagesCreatorService.js'
import {
  AccessTokenVerifier,
  AuthCookieWriter,
  AuthRefreshClient,
} from '@auction-market/auth-tools'
import { readAuthEdgeConfig } from './infrastructure/config/authEdgeConfig.js'
import { readListenPort } from './infrastructure/config/listenPort.js'
import { readSocketPath } from './infrastructure/config/socketPath.js'
import { readStorageKind } from './infrastructure/config/storageKind.js'
import { registerGracefulShutdown } from './infrastructure/shutdown/registerGracefulShutdown.js'
import { createSocketIoServer } from './infrastructure/socketIo/createSocketIoServer.js'
import { StorageFactory } from './infrastructure/storage/StorageFactory.js'

const listenPort = readListenPort()
const storageKind = readStorageKind()
const socketPath = readSocketPath()
const authEdgeConfig = readAuthEdgeConfig()

const storage = await StorageFactory.create(storageKind).catch((error: unknown) => {
  console.error(`failed to initialize ${storageKind} storage`, error)
  process.exit(1)
})

const accessTokenVerifier = await AccessTokenVerifier.create(authEdgeConfig.jwt)
const authRefreshClient = new AuthRefreshClient({
  authBaseUrl: authEdgeConfig.auth.baseUrl,
  internalServiceSecret: authEdgeConfig.auth.internalServiceSecret,
})
const authCookieWriter = new AuthCookieWriter(authEdgeConfig.cookies)
const messagesCreatorService = new MessagesCreatorService(storage.messagesRepository)

const { httpServer, io } = createSocketIoServer({
  verifier: accessTokenVerifier,
  refreshClient: authRefreshClient,
  cookieWriter: authCookieWriter,
  socketPath,
  chatUseCases: {
    joinChat: new JoinChat(messagesCreatorService, storage.messagesRepository),
    leaveChat: new LeaveChat(messagesCreatorService),
    postMessage: new PostMessage(messagesCreatorService),
  },
})

httpServer.listen(listenPort, () => {
  console.log(
    `Chat Socket.IO listening on http://localhost:${listenPort} path=${socketPath} (storage=${storageKind})`,
  )
})

registerGracefulShutdown([() => io.close(), () => storage.close()])
