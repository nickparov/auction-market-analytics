import 'dotenv/config'
import { JoinChat } from './application/useCases/joinChat/index.js'
import { LeaveChat } from './application/useCases/leaveChat/index.js'
import { PostMessage } from './application/useCases/postMessage/index.js'
import { MessagesCreatorService } from './application/services/MessagesCreatorService.js'
import { AccessTokenVerifier } from './infrastructure/auth/AccessTokenVerifier.js'
import { readJwtConfig } from './infrastructure/config/jwtConfig.js'
import { readListenPort } from './infrastructure/config/listenPort.js'
import { readSocketPath } from './infrastructure/config/socketPath.js'
import { readStorageKind } from './infrastructure/config/storageKind.js'
import { registerGracefulShutdown } from './infrastructure/shutdown/registerGracefulShutdown.js'
import { createSocketIoServer } from './infrastructure/socketIo/createSocketIoServer.js'
import { StorageFactory } from './infrastructure/storage/StorageFactory.js'

const listenPort = readListenPort()
const storageKind = readStorageKind()
const socketPath = readSocketPath()
const jwtConfig = readJwtConfig()

const storage = await StorageFactory.create(storageKind).catch((error: unknown) => {
  console.error(`failed to initialize ${storageKind} storage`, error)
  process.exit(1)
})

const accessTokenVerifier = await AccessTokenVerifier.create(jwtConfig)
const messagesCreatorService = new MessagesCreatorService(storage.messagesRepository)

const { httpServer, io } = createSocketIoServer({
  accessTokenVerifier,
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
