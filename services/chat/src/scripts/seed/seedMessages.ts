import type { NewChatMessage } from '../../domain/ChatMessage.js'

export type SeedMessage = NewChatMessage & {
  minutesAgo: number
}

export const seedMessages: SeedMessage[] = [
  {
    kind: 'system',
    senderId: 'system',
    authorName: 'System',
    body: 'Welcome to the global chat room! User ali has joined.',
    minutesAgo: 30,
  },
  {
    kind: 'text',
    senderId: 'seed-alice',
    authorName: 'Alice',
    body: 'Hey everyone, is anyone around?',
    minutesAgo: 29,
  },
  {
    kind: 'system',
    senderId: 'system',
    authorName: 'System',
    body: 'Welcome to the global chat room! User bob has joined.',
    minutesAgo: 25,
  },
  {
    kind: 'text',
    senderId: 'seed-bob',
    authorName: 'Bob',
    body: 'Hi Alice! Just got here.',
    minutesAgo: 24,
  },
  {
    kind: 'text',
    senderId: 'seed-alice',
    authorName: 'Alice',
    body: 'Did the Mongo migration go through?',
    minutesAgo: 20,
  },
  {
    kind: 'text',
    senderId: 'seed-bob',
    authorName: 'Bob',
    body: 'Yes, history survives restarts now.',
    minutesAgo: 18,
  },
  {
    kind: 'system',
    senderId: 'system',
    authorName: 'System',
    body: 'Welcome to the global chat room! User car has joined.',
    minutesAgo: 10,
  },
  {
    kind: 'text',
    senderId: 'seed-carol',
    authorName: 'Carol',
    body: 'Nice, I can see the whole conversation.',
    minutesAgo: 9,
  },
  {
    kind: 'system',
    senderId: 'system',
    authorName: 'System',
    body: 'User bob has left the global chat room.',
    minutesAgo: 5,
  },
]
