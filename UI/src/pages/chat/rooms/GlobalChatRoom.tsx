import ForumIcon from '@mui/icons-material/Forum'
import { ChatRoomAccordion } from '../components/ChatRoomAccordion'
import { ChatPanel } from '../components/ChatPanel'
import { useChatRoom } from '../hooks/useChatRoom'
import { GLOBAL_CHAT_ROOM_ID } from '../../../domain/chat/chatRoomIds'

export function GlobalChatRoom() {
  const {
    messages,
    isConnected,
    isTyping,
    currentUserId,
    connectChat,
    disconnectChat,
    sendMessage,
    notifyTyping,
  } = useChatRoom(GLOBAL_CHAT_ROOM_ID)

  return (
    <ChatRoomAccordion
      title="Global Room"
      icon={<ForumIcon color="primary" />}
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
