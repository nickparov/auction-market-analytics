import type { User } from '../../domain/entities/User.js'

export interface IUserRepository {
  findById(id: string): Promise<User | undefined>
  findByGoogleSubjectId(googleSubjectId: string): Promise<User | undefined>
  save(user: User): Promise<void>
}
