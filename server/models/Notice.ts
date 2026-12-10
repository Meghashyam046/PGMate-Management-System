import mongoose, { Schema, Document } from 'mongoose';

export interface INotice extends Document {
  title: string;
  description: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const noticeSchema = new Schema<INotice>(
  {
    title: {
      type: String,
      required: [true, 'Notice title is required'],
      trim: true,
      minlength: 3,
      maxlength: 150,
    },
    description: {
      type: String,
      required: [true, 'Notice description is required'],
      trim: true,
      minlength: 5,
      maxlength: 2000,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Author reference is required'],
    },
  },
  { timestamps: true }
);

noticeSchema.index({ createdAt: -1 });

const Notice =
  (mongoose.models.Notice as mongoose.Model<INotice> | undefined) ||
  mongoose.model<INotice>('Notice', noticeSchema);
export default Notice;
