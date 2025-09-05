import { Schema, model, Document } from 'mongoose';

export interface IUser extends Document {
    name: string;
    username: string;
    email: string;
    password: string;
    role: 'admin' | 'editor' | 'viewer' | 'guest';
    bio?: string;
    imageUrl?: string;
    imagePublicId?: string;
    createdAt: Date;
    updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
    {
        name: { type: String, required: true },
        username: { type: String, required: true, unique: true, lowercase: true },
        email: { type: String, required: true, unique: true },
        password: { type: String, required: true },
        role: { type: String, enum: ['admin', 'editor', 'viewer', 'guest'], default: 'guest' },
        bio: String,
        imageUrl: String,
        imagePublicId: String
    },
    { timestamps: true }
);

const User = model<IUser>('User', UserSchema);
export default User;
