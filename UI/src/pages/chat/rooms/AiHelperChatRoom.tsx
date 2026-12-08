import SmartToyIcon from '@mui/icons-material/SmartToy'
import { ChatRoomAccordion } from '../components/ChatRoomAccordion'
import { ChatPanel } from '../components/ChatPanel'
import { useChatRoom } from '../hooks/useChatRoom'
import { useSocket } from '../../../shared/socket/components/SocketContext'
import { aiHelperChatRoomId } from '../../../domain/chat/chatRoomIds'

export function AiHelperChatRoom() {
  const { socket } = useSocket()
  const {
    messages,
    isConnected,
    isTyping,
    currentUserId,
    connectChat,
    disconnectChat,
    sendMessage,
    notifyTyping,
  } = useChatRoom(aiHelperChatRoomId(socket?.id ?? ''))

  return (
    <ChatRoomAccordion
      title="AI Helper"
      icon={<SmartToyIcon color="primary" />}
      isConnected={isConnected}
      onConnect={connectChat}
      onDisconnect={disconnectChat}
    >
      <ChatPanel
        isConnected={isConnected}
        currentUserId={currentUserId}
        messages={messages}
        isTyping={isTyping}
        onSend={sendMessage}
        onTyping={notifyTyping}
      />
    </ChatRoomAccordion>
  )
}
