export type UserRole = 'owner' | 'tenant';
export type AllocationStatus = 'pending' | 'approved' | 'vacated';
export type RoomType = 'Single' | 'Double' | 'Triple' | 'Dormitory';
export type RoomStatus = 'Available' | 'Partially Occupied' | 'Full' | 'Maintenance';
export type ComplaintStatus = 'Open' | 'In Progress' | 'Resolved';
export type ComplaintPriority = 'Low' | 'Medium' | 'High';
export type PhotoCategory = 'Exterior' | 'Rooms' | 'Dining' | 'Amenities';
export type PaymentStatus = 'Pending' | 'Follow-up Sent' | 'Overdue' | 'Paid';
export type PaymentMode = 'UPI' | 'Bank Transfer' | 'Cash' | 'Card';

export interface Room {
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

export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  room: Room | null;
  roomId?: string | null;
  checkInDate: string | null;
  allocationStatus: AllocationStatus | null;
  preferredRoom?: string | null;
  preferredRoomType?: RoomType | null;
  applicationNote?: string;
  vacateRequestedAt?: string | null;
  vacatePlannedDate?: string | null;
  vacateReason?: string;
  createdAt: string;
}

export interface TenantItem {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: 'tenant';
  room: string | null;
  roomDetails: Room | null;
  preferredRoom?: string | null;
  preferredRoomDetails?: Room | null;
  preferredRoomType?: RoomType | null;
  applicationNote?: string;
  vacateRequestedAt?: string | null;
  vacatePlannedDate?: string | null;
  vacateReason?: string;
  checkInDate: string | null;
  allocationStatus: AllocationStatus;
  createdAt: string;
}

export interface ComplaintItem {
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
  tenantDetails?: {
    _id: string;
    name: string;
    email: string;
    phone: string;
  } | null;
  roomDetails?: {
    _id: string;
    roomNumber: string;
    floor: number;
  } | null;
}

export interface NoticeItem {
  _id: string;
  title: string;
  description: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PhotoItem {
  _id: string;
  title: string;
  category: PhotoCategory;
  caption: string;
  imageUrl: string;
  isSample: boolean;
  uploadedBy: string;
  createdAt: string;
}

export interface MenuDay {
  day: string;
  breakfast: string;
  lunch: string;
  snacks: string;
  dinner: string;
}

export interface PaymentItem {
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
  tenantDetails?: {
    _id: string;
    name: string;
    email: string;
    phone: string;
  } | null;
  roomDetails?: {
    _id: string;
    roomNumber: string;
    floor: number;
  } | null;
}

export interface PaymentSettings {
  payeeName: string;
  upiId: string;
  upiNumber: string;
  bankNote: string;
  updatedAt: string;
}

export interface PropertyLocation {
  propertyName: string;
  addressLine: string;
  city: string;
  lat: number;
  lng: number;
  landmarksNote: string;
  updatedAt: string;
}

export interface OwnerDashboardData {
  stats: {
    totalRooms: number;
    totalCapacity: number;
    occupiedBeds: number;
    availableBeds: number;
    occupancyRate: number;
    monthlyRevenuePotential: number;
    activeTenants: number;
    pendingAllocations: number;
    vacateRequests?: number;
    openComplaints: number;
    inProgressComplaints: number;
    resolvedComplaints: number;
    totalNotices: number;
  };
  roomsSummary: Room[];
  recentComplaints: Array<
    ComplaintItem & {
      tenantName: string;
      roomNumber: string | null;
    }
  >;
  recentNotices: NoticeItem[];
}

export interface TenantDashboardData {
  allocationStatus: AllocationStatus | null;
  checkInDate: string | null;
  room: Room | null;
  preferredRoomDetails?: Room | null;
  preferredRoomType?: RoomType | null;
  applicationNote?: string;
  vacateRequestedAt?: string | null;
  vacatePlannedDate?: string | null;
  vacateReason?: string;
  complaintStats: {
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
  };
  recentComplaints: ComplaintItem[];
  recentNotices: NoticeItem[];
}
