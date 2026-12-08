import { describe, expect, it } from 'vitest'
import { userRoomId } from './userRoom.js'

describe('userRoomId', () => {
  it('scopes rooms by verified user id', () => {
    expect(userRoomId('user-123')).toBe('user:user-123')
  })
})
