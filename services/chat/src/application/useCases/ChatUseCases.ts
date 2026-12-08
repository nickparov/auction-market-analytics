import type { JoinChat } from './joinChat/index.js'
import type { LeaveChat } from './leaveChat/index.js'
import type { PostMessage } from './postMessage/index.js'

export type ChatUseCases = {
  joinChat: JoinChat
  leaveChat: LeaveChat
  postMessage: PostMessage
}
