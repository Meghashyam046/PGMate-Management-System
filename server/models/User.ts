import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: 'owner' | 'tenant';
  room: mongoose.Types.ObjectId | null;
  checkInDate: Date | null;
  allocationStatus?: 'pending' | 'approved' | 'vacated' | null;
  preferredRoom?: mongoose.Types.ObjectId | null;
  preferredRoomType?: 'Single' | 'Double' | 'Triple' | 'Dormitory' | null;
  applicationNote?: string;
  vacateRequestedAt?: Date | null;
  vacatePlannedDate?: Date | null;
  vacateReason?: string;
  createdAt: Date;
  updatedAt: Date;
  matchPassword(enteredPassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^[0-9+\-\s]{7,15}$/, 'Please provide a valid phone number'],
    },
    role: {
      type: String,
      enum: ['owner', 'tenant'],
      default: 'tenant',
    },
    room: {
      type: Schema.Types.ObjectId,
      ref: 'Room',
      default: null,
    },
    checkInDate: {
      type: Date,
      default: null,
    },
    allocationStatus: {
      type: String,
      enum: ['pending', 'approved', 'vacated', null],
      default: function (this: IUser): 'pending' | null {
        return this.role === 'tenant' ? 'pending' : null;
      },
    },
    preferredRoom: {
      type: Schema.Types.ObjectId,
      ref: 'Room',
      default: null,
    },
    preferredRoomType: {
      type: String,
      enum: ['Single', 'Double', 'Triple', 'Dormitory'],
      default: null,
    },
    applicationNote: {
      type: String,
      default: '',
    },
    vacateRequestedAt: {
      type: Date,
      default: null,
    },
    vacatePlannedDate: {
      type: Date,
      default: null,
    },
    vacateReason: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, allocationStatus: 1 });
userSchema.index({ room: 1 });

userSchema.pre('save', async function (this: IUser) {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword: string): Promise<boolean> {
  return bcrypt.compare(enteredPassword, this.password);
};

const User =
  (mongoose.models.User as mongoose.Model<IUser> | undefined) ||
  mongoose.model<IUser>('User', userSchema);
export default User;
