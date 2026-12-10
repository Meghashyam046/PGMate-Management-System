import mongoose, { Schema, Document } from 'mongoose';

export interface IRoom extends Document {
  roomNumber: string;
  floor: number;
  roomType: 'Single' | 'Double' | 'Triple' | 'Dormitory';
  rent: number;
  capacity: number;
  occupiedBeds: number;
  availableBeds: number;
  status: 'Available' | 'Partially Occupied' | 'Full' | 'Maintenance';
  createdAt: Date;
  updatedAt: Date;
}

const roomSchema = new Schema<IRoom>(
  {
    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    floor: {
      type: Number,
      required: [true, 'Floor number is required'],
      min: 0,
    },
    roomType: {
      type: String,
      required: [true, 'Room type is required'],
      enum: ['Single', 'Double', 'Triple', 'Dormitory'],
    },
    rent: {
      type: Number,
      required: [true, 'Monthly rent is required'],
      min: 0,
    },
    capacity: {
      type: Number,
      required: [true, 'Room capacity is required'],
      min: 1,
    },
    occupiedBeds: {
      type: Number,
      default: 0,
      min: 0,
    },
    availableBeds: {
      type: Number,
      default: function (this: IRoom) {
        return this.capacity - (this.occupiedBeds || 0);
      },
      min: 0,
    },
    status: {
      type: String,
      enum: ['Available', 'Partially Occupied', 'Full', 'Maintenance'],
      default: 'Available',
    },
  },
  { timestamps: true }
);

roomSchema.index({ status: 1, floor: 1 });

roomSchema.pre('save', function (this: IRoom) {
  if (this.occupiedBeds > this.capacity) {
    throw new Error('Occupied beds cannot exceed room capacity');
  }
  this.availableBeds = this.capacity - this.occupiedBeds;

  if (this.status === 'Maintenance' && this.occupiedBeds === 0) {
    return;
  }
  if (this.occupiedBeds === 0) {
    this.status = 'Available';
  } else if (this.occupiedBeds < this.capacity) {
    this.status = 'Partially Occupied';
  } else {
    this.status = 'Full';
  }
});

const Room =
  (mongoose.models.Room as mongoose.Model<IRoom> | undefined) ||
  mongoose.model<IRoom>('Room', roomSchema);
export default Room;
