export type UserRole = 'owner' | 'tenant';
export type AllocationStatus = 'pending' | 'approved' | 'vacated';
export type RoomType = 'Single' | 'Double' | 'Triple' | 'Dormitory';
export type RoomStatus = 'Available' | 'Partially Occupied' | 'Full' | 'Maintenance';
export type ComplaintStatus = 'Open' | 'In Progress' | 'Resolved';
export type ComplaintPriority = 'Low' | 'Medium' | 'High';
export type PhotoCategory = 'Exterior' | 'Rooms' | 'Dining' | 'Amenities';
export type PaymentStatus = 'Pending' | 'Follow-up Sent' | 'Overdue' | 'Paid';
export type PaymentMode = 'UPI' | 'Bank Transfer' | 'Cash' | 'Card';

export interface RoomSummary {
  _id: string;
  roomNumber: string;
  floor: number;
  roomType: RoomType;
  rent: number;
  capacity: number;
  occupiedBeds: number;
  availableBeds: number;
  status: RoomStatus;
}

export interface UserRecord {
  _id: string;
  name: string;
  email: string;
  password: string;
  phone: string;
  role: UserRole;
  room: string | null;
  checkInDate: string | null;
  allocationStatus: AllocationStatus | null;
  preferredRoom?: string | null;
  preferredRoomType?: RoomType | null;
  applicationNote?: string;
  vacateRequestedAt?: string | null;
  vacatePlannedDate?: string | null;
  vacateReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RoomRecord {
  _id: string;
  roomNumber: string;
  floor: number;
  roomType: RoomType;
  rent: number;
  capacity: number;
  occupiedBeds: number;
  availableBeds: number;
  status: RoomStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintRecord {
  _id: string;
  title: string;
  description: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  tenant: string;
  room: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NoticeRecord {
  _id: string;
  title: string;
  description: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PhotoRecord {
  _id: string;
  title: string;
  category: PhotoCategory;
  caption: string;
  imageUrl: string;
  isSample: boolean;
  uploadedBy: string;
  createdAt: string;
}

export interface MenuDayRecord {
  day: string;
  breakfast: string;
  lunch: string;
  snacks: string;
  dinner: string;
}

export interface PaymentRecord {
  _id: string;
  tenant: string;
  room: string | null;
  billingMonth: string;
  amount: number;
  dueDate: string;
  status: PaymentStatus;
  followUpCount: number;
  lastFollowUpAt: string | null;
  followUpNote: string;
  paymentMode: PaymentMode | null;
  transactionRef?: string | null;
  paidByTenant?: boolean;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentSettingsRecord {
  payeeName: string;
  upiId: string;
  upiNumber: string;
  bankNote: string;
  updatedAt: string;
}

export interface PropertyLocationRecord {
  propertyName: string;
  addressLine: string;
  city: string;
  lat: number;
  lng: number;
  landmarksNote: string;
  updatedAt: string;
}
