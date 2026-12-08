import type { ReactNode } from 'react'
import type { MessageRenderContext } from './MessageRenderContext'
import type { UIChatMessage } from '../../../../domain/chat/UIChatMessage'

export type MessageRenderer = (
  message: UIChatMessage,
  context: MessageRenderContext,
) => ReactNode
