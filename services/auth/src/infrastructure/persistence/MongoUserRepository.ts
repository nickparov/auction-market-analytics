import { User } from '../../domain/entities/User.js'
import type { IUserRepository } from '../../application/ports/IUserRepository.js'
import { UserModel, type UserDocument } from './models/UserModel.js'

export class MongoUserRepository implements IUserRepository {
  async findById(id: string): Promise<User | undefined> {
    const document = await UserModel.findById(id).lean<UserDocument>()
    return document ? this.toEntity(document) : undefined
  }

  async findByGoogleSubjectId(googleSubjectId: string): Promise<User | undefined> {
    const document = await UserModel.findOne({ googleSubjectId }).lean<UserDocument>()
    return document ? this.toEntity(document) : undefined
  }

  async save(user: User): Promise<void> {
    await UserModel.updateOne(
      { _id: user.id },
      {
        $set: {
          googleSubjectId: user.googleSubjectId,
          email: user.email,
          displayName: user.displayName,
          pictureUrl: user.pictureUrl,
        },
      },
      { upsert: true },
    )
  }

  private toEntity(document: UserDocument): User {
    return new User(document._id, document.googleSubjectId, document.email, document.displayName, document.pictureUrl)
  }
}
