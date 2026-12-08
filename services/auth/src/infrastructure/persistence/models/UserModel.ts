import mongoose, { type InferSchemaType } from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    googleSubjectId: { type: String, required: true, unique: true },
    email: { type: String, required: true },
    displayName: { type: String, required: true },
    pictureUrl: { type: String, required: true, default: '' },
  },
  { collection: 'users', timestamps: true },
)

export type UserDocument = InferSchemaType<typeof userSchema> & { _id: string }

export const UserModel = mongoose.model('User', userSchema)
