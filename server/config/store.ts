import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Room from '../models/Room.js';
import Complaint from '../models/Complaint.js';
import Notice from '../models/Notice.js';
import { isMongoConnected } from './db.js';
import AppError from '../utils/AppError.js';
import type {
  UserRecord,
  RoomRecord,
  ComplaintRecord,
  NoticeRecord,
  PhotoRecord,
  MenuDayRecord,
  PaymentRecord,
  PaymentSettingsRecord,
  PropertyLocationRecord,
  RoomStatus,
  RoomType,
  ComplaintStatus,
  ComplaintPriority,
  AllocationStatus,
  UserRole,
  PhotoCategory,
  PaymentMode,
} from '../types.js';

interface LocalDatabase {
  users: UserRecord[];
  rooms: RoomRecord[];
  complaints: ComplaintRecord[];
  notices: NoticeRecord[];
  photos: PhotoRecord[];
  menu: MenuDayRecord[];
  payments: PaymentRecord[];
  paymentSettings: PaymentSettingsRecord;
  location: PropertyLocationRecord;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'pgmate-db.json');

const generateId = (): string => crypto.randomBytes(12).toString('hex');

const DEFAULT_SAMPLE_PHOTOS = (): PhotoRecord[] => {
  const now = new Date().toISOString();
  return [
    {
      _id: 'sample_exterior_01',
      title: 'PGMate Residence Exterior',
      category: 'Exterior',
      caption: 'Modern co-living building facade with balconies and secured lobby entrance.',
      imageUrl: '/src/assets/images/pg_building_exterior_1796814908023.jpg',
      isSample: true,
      uploadedBy: 'system',
      createdAt: now,
    },
    {
      _id: 'sample_room_02',
      title: 'Twin-Sharing Furnished Bedroom',
      category: 'Rooms',
      caption: 'Ventilated twin-sharing suite with personal study desks, lamps, and wardrobes.',
      imageUrl: '/src/assets/images/pg_twin_room_1796814907936.jpg',
      isSample: true,
      uploadedBy: 'system',
      createdAt: now,
    },
    {
      _id: 'sample_dining_03',
      title: 'Hygienic Dining & Mess Hall',
      category: 'Dining',
      caption: 'Bright communal dining space serving fresh breakfast, lunch, snacks, and dinner.',
      imageUrl: '/src/assets/images/pg_dining_mess_1796814908155.jpg',
      isSample: true,
      uploadedBy: 'system',
      createdAt: now,
    },
    {
      _id: 'sample_lounge_04',
      title: 'Co-Living Study & Lounge',
      category: 'Amenities',
      caption: 'High-speed Wi-Fi workspace and common relaxation area for residents.',
      imageUrl: '/src/assets/images/pg_study_lounge_1796814908913.jpg',
      isSample: true,
      uploadedBy: 'system',
      createdAt: now,
    },
  ];
};

const DEFAULT_WEEKLY_MENU = (): MenuDayRecord[] => [
  {
    day: 'Monday',
    breakfast: 'Mallige Idli, Uddina Vada, Sambar, Coconut Chutney & Filter Coffee',
    lunch: 'Bisi Bele Bath, Boondi, Steamed Rice, Rasam & Curd',
    snacks: 'Maddur Vada & Bengaluru Filter Coffee / Tea',
    dinner: 'Chapati, Paneer Butter Masala, Jeera Rice & Salad',
  },
  {
    day: 'Tuesday',
    breakfast: 'Khara Bath & Kesari Bath (Chow Chow Bath), Chutney & Filter Coffee',
    lunch: 'Ragi Mudde / Rice, Bassaru / Palak Dal, Cabbage Palya & Buttermilk',
    snacks: 'Mangalore Bajji & Masala Chai',
    dinner: 'Phulka, Mixed Veg Kurma, Dal Tadka & Steamed Rice',
  },
  {
    day: 'Wednesday',
    breakfast: 'Crispy Masala Dose, Red Garlic Chutney, Potato Palya & Filter Coffee',
    lunch: 'Steamed Rice, Andhra Chicken Curry / Mushroom Masala, Rasam & Curd',
    snacks: 'Nippat Masala & Ginger Tea',
    dinner: 'Chapati, Chole Masala, Vegetable Pulao & Boondi Raita',
  },
  {
    day: 'Thursday',
    breakfast: 'Akki Rotti with Spicy Chutney, Boiled Eggs / Banana & Coffee',
    lunch: 'Puliyogare, Steamed Rice, Tomato Rasam, Beans Palya & Papad',
    snacks: 'Sweet Corn Sundal & Lemon Tea',
    dinner: 'Phulka, Egg Masala / Kadai Veg, Dal Fry & Curd Rice',
  },
  {
    day: 'Friday',
    breakfast: 'Ghee Ven Pongal, Medu Vada, Sambar, Chutney & Filter Coffee',
    lunch: 'Veg Pulao, Veg Kurma, Steamed Rice, Drumstick Sambar & Curd',
    snacks: 'Onion Pakoda & Filter Coffee',
    dinner: 'Chapati, Dal Makhani, Peas Pulao & Mysore Pak / Gulab Jamun',
  },
  {
    day: 'Saturday',
    breakfast: 'Set Dose & Veg Saagu, Sprouts Bowl & Filter Coffee',
    lunch: 'Vangi Bath, Steamed Rice, Kosambari Salad, Rasam & Curd',
    snacks: 'Bhel Puri & Masala Chai',
    dinner: 'Phulka, Kadai Paneer, Jeera Rice & Hot Tomato Soup',
  },
  {
    day: 'Sunday',
    breakfast: 'Puri Saagu / Chole Bhature, Fresh Fruit & Filter Coffee',
    lunch: 'Bengaluru Special Donne Chicken / Paneer Biryani, Raita & Sweet',
    snacks: 'Masala Vada & Ginger Tea',
    dinner: 'Soft Khichdi, Chapati, Aloo Matar, Curd Rice & Pickle',
  },
];

const DEFAULT_PAYMENT_SETTINGS = (): PaymentSettingsRecord => ({
  payeeName: 'PGMate Bengaluru Smart Living',
  upiId: 'pgmate.blr@okaxis',
  upiNumber: '+91 98765 43210',
  bankNote: 'Mention your Room No. and Name in UPI payment remarks.',
  updatedAt: new Date().toISOString(),
});

const DEFAULT_LOCATION = (): PropertyLocationRecord => ({
  propertyName: 'PGMate Smart Residence — Bengaluru',
  addressLine: '2nd Cross, Sector 4 Main Road, HSR / Koramangala Link',
  city: 'Bengaluru, Karnataka 560034',
  lat: 12.9352,
  lng: 77.6245,
  landmarksNote: 'Easy access to Outer Ring Road tech hubs, metro bus corridor, and neighborhood eateries.',
  updatedAt: new Date().toISOString(),
});

const computeRoomState = (
  capacity: number,
  occupiedBeds: number,
  requestedStatus?: RoomStatus
): { availableBeds: number; status: RoomStatus } => {
  if (occupiedBeds > capacity) {
    throw new AppError('Occupied beds cannot exceed room capacity', 400);
  }
  const availableBeds = capacity - occupiedBeds;
  if (requestedStatus === 'Maintenance' && occupiedBeds === 0) {
    return { availableBeds, status: 'Maintenance' };
  }
  if (occupiedBeds === 0) {
    return { availableBeds, status: 'Available' };
  }
  if (occupiedBeds < capacity) {
    return { availableBeds, status: 'Partially Occupied' };
  }
  return { availableBeds, status: 'Full' };
};

const readLocalDb = (): LocalDatabase => {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const initial: LocalDatabase = {
      users: [],
      rooms: [],
      complaints: [],
      notices: [],
      photos: DEFAULT_SAMPLE_PHOTOS(),
      menu: DEFAULT_WEEKLY_MENU(),
      payments: [],
      paymentSettings: DEFAULT_PAYMENT_SETTINGS(),
      location: DEFAULT_LOCATION(),
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
  let mutated = false;
  if (!parsed.photos || parsed.photos.length === 0) {
    parsed.photos = DEFAULT_SAMPLE_PHOTOS();
    mutated = true;
  }
  if (!parsed.menu || parsed.menu.length === 0) {
    parsed.menu = DEFAULT_WEEKLY_MENU();
    mutated = true;
  }
  if (!parsed.payments) {
    parsed.payments = [];
    mutated = true;
  }
  if (!parsed.paymentSettings) {
    parsed.paymentSettings = DEFAULT_PAYMENT_SETTINGS();
    mutated = true;
  }
  if (!parsed.location) {
    parsed.location = DEFAULT_LOCATION();
    mutated = true;
  }
  const complete: LocalDatabase = {
    users: parsed.users || [],
    rooms: parsed.rooms || [],
    complaints: parsed.complaints || [],
    notices: parsed.notices || [],
    photos: parsed.photos,
    menu: parsed.menu,
    payments: parsed.payments,
    paymentSettings: parsed.paymentSettings,
    location: parsed.location,
  };
  if (mutated) {
    writeLocalDb(complete);
  }
  return complete;
};

const writeLocalDb = (data: LocalDatabase): void => {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
};

const serializeMongoDoc = <T>(doc: unknown): T => {
  const plain = JSON.parse(JSON.stringify(doc)) as T;
  return plain;
};

const isValidObjectId = (id: string): boolean => {
  if (isMongoConnected()) {
    return mongoose.Types.ObjectId.isValid(id);
  }
  return /^[a-f0-9]{24}$/i.test(id);
};

export const store = {
  // ================= USERS =================
  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.toLowerCase().trim();
    if (isMongoConnected()) {
      const user = await User.findOne({ email: normalized }).select('+password').lean();
      return user ? serializeMongoDoc<UserRecord>(user) : null;
    }
    const db = readLocalDb();
    return db.users.find((u) => u.email === normalized) || null;
  },

  async findUserById(id: string): Promise<UserRecord | null> {
    if (!isValidObjectId(id)) return null;
    if (isMongoConnected()) {
      const user = await User.findById(id).lean();
      return user ? serializeMongoDoc<UserRecord>(user) : null;
    }
    const db = readLocalDb();
    return db.users.find((u) => u._id === id) || null;
  },

  async createUser(input: {
    name: string;
    email: string;
    password: string;
    phone: string;
    role: UserRole;
  }): Promise<UserRecord> {
    const normalizedEmail = input.email.toLowerCase().trim();
    if (isMongoConnected()) {
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) {
        throw new AppError('An account with this email already exists', 409);
      }
      const created = await User.create({
        name: input.name,
        email: normalizedEmail,
        password: input.password,
        phone: input.phone,
        role: input.role,
      });
      const safe = await User.findById(created._id).lean();
      return serializeMongoDoc<UserRecord>(safe);
    }

    const db = readLocalDb();
    if (db.users.some((u) => u.email === normalizedEmail)) {
      throw new AppError('An account with this email already exists', 409);
    }
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(input.password, salt);
    const now = new Date().toISOString();
    const record: UserRecord = {
      _id: generateId(),
      name: input.name,
      email: normalizedEmail,
      password: passwordHash,
      phone: input.phone,
      role: input.role,
      room: null,
      checkInDate: null,
      allocationStatus: input.role === 'tenant' ? 'pending' : null,
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(record);
    writeLocalDb(db);
    return record;
  },

  async verifyUserPassword(user: UserRecord, candidate: string): Promise<boolean> {
    return bcrypt.compare(candidate, user.password);
  },

  async updateUserProfile(
    id: string,
    updates: { name?: string; phone?: string }
  ): Promise<UserRecord> {
    if (!isValidObjectId(id)) {
      throw new AppError('User not found', 404);
    }
    if (isMongoConnected()) {
      const user = await User.findById(id);
      if (!user) throw new AppError('User not found', 404);
      if (updates.name !== undefined) user.name = updates.name;
      if (updates.phone !== undefined) user.phone = updates.phone;
      await user.save();
      const safe = await User.findById(id).lean();
      return serializeMongoDoc<UserRecord>(safe);
    }

    const db = readLocalDb();
    const idx = db.users.findIndex((u) => u._id === id);
    if (idx === -1) throw new AppError('User not found', 404);
    if (updates.name !== undefined) db.users[idx].name = updates.name;
    if (updates.phone !== undefined) db.users[idx].phone = updates.phone;
    db.users[idx].updatedAt = new Date().toISOString();
    writeLocalDb(db);
    return db.users[idx];
  },

  async listTenants(): Promise<UserRecord[]> {
    if (isMongoConnected()) {
      const tenants = await User.find({ role: 'tenant' }).sort({ createdAt: -1 }).lean();
      return tenants.map((t) => serializeMongoDoc<UserRecord>(t));
    }
    const db = readLocalDb();
    return db.users
      .filter((u) => u.role === 'tenant')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async updateTenantAllocation(
    id: string,
    data: {
      room: string | null;
      checkInDate: string | null;
      allocationStatus: AllocationStatus;
    }
  ): Promise<UserRecord> {
    if (!isValidObjectId(id)) {
      throw new AppError('Tenant not found', 404);
    }
    if (isMongoConnected()) {
      const user = await User.findById(id);
      if (!user || user.role !== 'tenant') throw new AppError('Tenant not found', 404);
      user.room = data.room ? new mongoose.Types.ObjectId(data.room) : null;
      user.checkInDate = data.checkInDate ? new Date(data.checkInDate) : null;
      user.allocationStatus = data.allocationStatus;
      user.preferredRoom = null;
      user.preferredRoomType = null;
      user.applicationNote = '';
      user.vacateRequestedAt = null;
      user.vacatePlannedDate = null;
      user.vacateReason = '';
      await user.save();
      const safe = await User.findById(id).lean();
      return serializeMongoDoc<UserRecord>(safe);
    }

    const db = readLocalDb();
    const idx = db.users.findIndex((u) => u._id === id && u.role === 'tenant');
    if (idx === -1) throw new AppError('Tenant not found', 404);
    db.users[idx].room = data.room;
    db.users[idx].checkInDate = data.checkInDate;
    db.users[idx].allocationStatus = data.allocationStatus;
    db.users[idx].preferredRoom = null;
    db.users[idx].preferredRoomType = null;
    db.users[idx].applicationNote = '';
    db.users[idx].vacateRequestedAt = null;
    db.users[idx].vacatePlannedDate = null;
    db.users[idx].vacateReason = '';
    db.users[idx].updatedAt = new Date().toISOString();
    writeLocalDb(db);
    return db.users[idx];
  },

  async submitRoomApplication(
    tenantId: string,
    input: {
      roomId: string | null;
      preferredRoomType: RoomType | null;
      note: string;
    }
  ): Promise<UserRecord> {
    if (!isValidObjectId(tenantId)) {
      throw new AppError('Tenant not found', 404);
    }
    if (isMongoConnected()) {
      const user = await User.findById(tenantId);
      if (!user || user.role !== 'tenant') throw new AppError('Tenant not found', 404);
      user.preferredRoom = input.roomId ? new mongoose.Types.ObjectId(input.roomId) : null;
      user.preferredRoomType = input.preferredRoomType;
      user.applicationNote = input.note;
      if (user.allocationStatus === 'vacated') {
        user.allocationStatus = 'pending';
      }
      await user.save();
      const safe = await User.findById(tenantId).lean();
      return serializeMongoDoc<UserRecord>(safe);
    }

    const db = readLocalDb();
    const idx = db.users.findIndex((u) => u._id === tenantId && u.role === 'tenant');
    if (idx === -1) throw new AppError('Tenant not found', 404);
    db.users[idx].preferredRoom = input.roomId;
    db.users[idx].preferredRoomType = input.preferredRoomType;
    db.users[idx].applicationNote = input.note;
    if (db.users[idx].allocationStatus === 'vacated') {
      db.users[idx].allocationStatus = 'pending';
    }
    db.users[idx].updatedAt = new Date().toISOString();
    writeLocalDb(db);
    return db.users[idx];
  },

  async submitVacateRequest(
    tenantId: string,
    input: { plannedDate: string; reason: string }
  ): Promise<UserRecord> {
    if (!isValidObjectId(tenantId)) {
      throw new AppError('Tenant not found', 404);
    }
    const now = new Date().toISOString();
    if (isMongoConnected()) {
      const user = await User.findById(tenantId);
      if (!user || user.role !== 'tenant') throw new AppError('Tenant not found', 404);
      user.vacateRequestedAt = new Date(now);
      user.vacatePlannedDate = new Date(input.plannedDate);
      user.vacateReason = input.reason;
      await user.save();
      const safe = await User.findById(tenantId).lean();
      return serializeMongoDoc<UserRecord>(safe);
    }

    const db = readLocalDb();
    const idx = db.users.findIndex((u) => u._id === tenantId && u.role === 'tenant');
    if (idx === -1) throw new AppError('Tenant not found', 404);
    db.users[idx].vacateRequestedAt = now;
    db.users[idx].vacatePlannedDate = input.plannedDate;
    db.users[idx].vacateReason = input.reason;
    db.users[idx].updatedAt = now;
    writeLocalDb(db);
    return db.users[idx];
  },

  async cancelVacateRequest(tenantId: string): Promise<UserRecord> {
    if (!isValidObjectId(tenantId)) {
      throw new AppError('Tenant not found', 404);
    }
    if (isMongoConnected()) {
      const user = await User.findById(tenantId);
      if (!user || user.role !== 'tenant') throw new AppError('Tenant not found', 404);
      user.vacateRequestedAt = null;
      user.vacatePlannedDate = null;
      user.vacateReason = '';
      await user.save();
      const safe = await User.findById(tenantId).lean();
      return serializeMongoDoc<UserRecord>(safe);
    }

    const db = readLocalDb();
    const idx = db.users.findIndex((u) => u._id === tenantId && u.role === 'tenant');
    if (idx === -1) throw new AppError('Tenant not found', 404);
    db.users[idx].vacateRequestedAt = null;
    db.users[idx].vacatePlannedDate = null;
    db.users[idx].vacateReason = '';
    db.users[idx].updatedAt = new Date().toISOString();
    writeLocalDb(db);
    return db.users[idx];
  },

  // ================= ROOMS =================
  async listRooms(): Promise<RoomRecord[]> {
    if (isMongoConnected()) {
      const rooms = await Room.find().sort({ floor: 1, roomNumber: 1 }).lean();
      return rooms.map((r) => serializeMongoDoc<RoomRecord>(r));
    }
    const db = readLocalDb();
    return [...db.rooms].sort(
      (a, b) => a.floor - b.floor || a.roomNumber.localeCompare(b.roomNumber)
    );
  },

  async findRoomById(id: string): Promise<RoomRecord | null> {
    if (!isValidObjectId(id)) return null;
    if (isMongoConnected()) {
      const room = await Room.findById(id).lean();
      return room ? serializeMongoDoc<RoomRecord>(room) : null;
    }
    const db = readLocalDb();
    return db.rooms.find((r) => r._id === id) || null;
  },

  async createRoom(input: {
    roomNumber: string;
    floor: number;
    roomType: RoomType;
    rent: number;
    capacity: number;
    status?: RoomStatus;
  }): Promise<RoomRecord> {
    const normalizedRoomNumber = input.roomNumber.toUpperCase().trim();
    if (isMongoConnected()) {
      const exists = await Room.findOne({ roomNumber: normalizedRoomNumber });
      if (exists) throw new AppError(`Room ${normalizedRoomNumber} already exists`, 409);
      const created = await Room.create({
        ...input,
        roomNumber: normalizedRoomNumber,
        occupiedBeds: 0,
      });
      return serializeMongoDoc<RoomRecord>(created);
    }

    const db = readLocalDb();
    if (db.rooms.some((r) => r.roomNumber === normalizedRoomNumber)) {
      throw new AppError(`Room ${normalizedRoomNumber} already exists`, 409);
    }
    const { availableBeds, status } = computeRoomState(input.capacity, 0, input.status);
    const now = new Date().toISOString();
    const room: RoomRecord = {
      _id: generateId(),
      roomNumber: normalizedRoomNumber,
      floor: input.floor,
      roomType: input.roomType,
      rent: input.rent,
      capacity: input.capacity,
      occupiedBeds: 0,
      availableBeds,
      status,
      createdAt: now,
      updatedAt: now,
    };
    db.rooms.push(room);
    writeLocalDb(db);
    return room;
  },

  async updateRoom(
    id: string,
    updates: {
      roomNumber?: string;
      floor?: number;
      roomType?: RoomType;
      rent?: number;
      capacity?: number;
      occupiedBeds?: number;
      status?: RoomStatus;
    }
  ): Promise<RoomRecord> {
    if (!isValidObjectId(id)) {
      throw new AppError('Room not found', 404);
    }
    if (isMongoConnected()) {
      const room = await Room.findById(id);
      if (!room) throw new AppError('Room not found', 404);
      if (updates.roomNumber !== undefined) {
        const normalized = updates.roomNumber.toUpperCase().trim();
        const dup = await Room.findOne({ roomNumber: normalized, _id: { $ne: id } });
        if (dup) throw new AppError(`Room ${normalized} already exists`, 409);
        room.roomNumber = normalized;
      }
      if (updates.floor !== undefined) room.floor = updates.floor;
      if (updates.roomType !== undefined) room.roomType = updates.roomType;
      if (updates.rent !== undefined) room.rent = updates.rent;
      if (updates.occupiedBeds !== undefined) room.occupiedBeds = updates.occupiedBeds;
      if (updates.capacity !== undefined) {
        if (updates.capacity < room.occupiedBeds) {
          throw new AppError(
            `Capacity cannot be less than occupied beds (${room.occupiedBeds})`,
            400
          );
        }
        room.capacity = updates.capacity;
      }
      if (updates.status !== undefined) {
        if (updates.status === 'Maintenance' && room.occupiedBeds > 0) {
          throw new AppError('Cannot mark an occupied room as Maintenance', 400);
        }
        room.status = updates.status;
      }
      await room.save();
      return serializeMongoDoc<RoomRecord>(room);
    }

    const db = readLocalDb();
    const idx = db.rooms.findIndex((r) => r._id === id);
    if (idx === -1) throw new AppError('Room not found', 404);
    const current = db.rooms[idx];

    if (updates.roomNumber !== undefined) {
      const normalized = updates.roomNumber.toUpperCase().trim();
      if (db.rooms.some((r) => r.roomNumber === normalized && r._id !== id)) {
        throw new AppError(`Room ${normalized} already exists`, 409);
      }
      current.roomNumber = normalized;
    }
    if (updates.floor !== undefined) current.floor = updates.floor;
    if (updates.roomType !== undefined) current.roomType = updates.roomType;
    if (updates.rent !== undefined) current.rent = updates.rent;
    if (updates.occupiedBeds !== undefined) current.occupiedBeds = updates.occupiedBeds;
    if (updates.capacity !== undefined) {
      if (updates.capacity < current.occupiedBeds) {
        throw new AppError(
          `Capacity cannot be less than occupied beds (${current.occupiedBeds})`,
          400
        );
      }
      current.capacity = updates.capacity;
    }
    if (updates.status === 'Maintenance' && current.occupiedBeds > 0) {
      throw new AppError('Cannot mark an occupied room as Maintenance', 400);
    }

    const computed = computeRoomState(
      current.capacity,
      current.occupiedBeds,
      updates.status ?? current.status
    );
    current.availableBeds = computed.availableBeds;
    current.status = computed.status;
    current.updatedAt = new Date().toISOString();
    writeLocalDb(db);
    return current;
  },

  async deleteRoom(id: string): Promise<void> {
    if (!isValidObjectId(id)) {
      throw new AppError('Room not found', 404);
    }
    if (isMongoConnected()) {
      const room = await Room.findById(id);
      if (!room) throw new AppError('Room not found', 404);
      if (room.occupiedBeds > 0) {
        throw new AppError('Cannot delete a room while tenants are allocated to it', 409);
      }
      await room.deleteOne();
      return;
    }

    const db = readLocalDb();
    const idx = db.rooms.findIndex((r) => r._id === id);
    if (idx === -1) throw new AppError('Room not found', 404);
    if (db.rooms[idx].occupiedBeds > 0) {
      throw new AppError('Cannot delete a room while tenants are allocated to it', 409);
    }
    db.rooms.splice(idx, 1);
    writeLocalDb(db);
  },

  // ================= COMPLAINTS =================
  async listComplaints(filter: { tenantId?: string } = {}): Promise<ComplaintRecord[]> {
    if (isMongoConnected()) {
      const query = filter.tenantId ? { tenant: filter.tenantId } : {};
      const items = await Complaint.find(query).sort({ createdAt: -1 }).lean();
      return items.map((c) => serializeMongoDoc<ComplaintRecord>(c));
    }
    const db = readLocalDb();
    return db.complaints
      .filter((c) => (!filter.tenantId ? true : c.tenant === filter.tenantId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async findComplaintById(id: string): Promise<ComplaintRecord | null> {
    if (!isValidObjectId(id)) return null;
    if (isMongoConnected()) {
      const item = await Complaint.findById(id).lean();
      return item ? serializeMongoDoc<ComplaintRecord>(item) : null;
    }
    const db = readLocalDb();
    return db.complaints.find((c) => c._id === id) || null;
  },

  async createComplaint(input: {
    title: string;
    description: string;
    priority: ComplaintPriority;
    tenant: string;
    room: string | null;
  }): Promise<ComplaintRecord> {
    if (isMongoConnected()) {
      const created = await Complaint.create({
        title: input.title,
        description: input.description,
        priority: input.priority,
        tenant: input.tenant,
        room: input.room,
        status: 'Open',
      });
      return serializeMongoDoc<ComplaintRecord>(created);
    }
    const db = readLocalDb();
    const now = new Date().toISOString();
    const item: ComplaintRecord = {
      _id: generateId(),
      title: input.title,
      description: input.description,
      status: 'Open',
      priority: input.priority,
      tenant: input.tenant,
      room: input.room,
      resolvedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    db.complaints.unshift(item);
    writeLocalDb(db);
    return item;
  },

  async updateComplaintStatus(id: string, status: ComplaintStatus): Promise<ComplaintRecord> {
    if (!isValidObjectId(id)) {
      throw new AppError('Complaint not found', 404);
    }
    if (isMongoConnected()) {
      const complaint = await Complaint.findById(id);
      if (!complaint) throw new AppError('Complaint not found', 404);
      complaint.status = status;
      await complaint.save();
      return serializeMongoDoc<ComplaintRecord>(complaint);
    }
    const db = readLocalDb();
    const idx = db.complaints.findIndex((c) => c._id === id);
    if (idx === -1) throw new AppError('Complaint not found', 404);
    db.complaints[idx].status = status;
    db.complaints[idx].resolvedAt = status === 'Resolved' ? new Date().toISOString() : null;
    db.complaints[idx].updatedAt = new Date().toISOString();
    writeLocalDb(db);
    return db.complaints[idx];
  },

  async deleteComplaint(id: string): Promise<void> {
    if (!isValidObjectId(id)) {
      throw new AppError('Complaint not found', 404);
    }
    if (isMongoConnected()) {
      const res = await Complaint.findByIdAndDelete(id);
      if (!res) throw new AppError('Complaint not found', 404);
      return;
    }
    const db = readLocalDb();
    const idx = db.complaints.findIndex((c) => c._id === id);
    if (idx === -1) throw new AppError('Complaint not found', 404);
    db.complaints.splice(idx, 1);
    writeLocalDb(db);
  },

  // ================= NOTICES =================
  async listNotices(): Promise<NoticeRecord[]> {
    if (isMongoConnected()) {
      const items = await Notice.find().sort({ createdAt: -1 }).lean();
      return items.map((n) => serializeMongoDoc<NoticeRecord>(n));
    }
    const db = readLocalDb();
    return [...db.notices].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async findNoticeById(id: string): Promise<NoticeRecord | null> {
    if (!isValidObjectId(id)) return null;
    if (isMongoConnected()) {
      const item = await Notice.findById(id).lean();
      return item ? serializeMongoDoc<NoticeRecord>(item) : null;
    }
    const db = readLocalDb();
    return db.notices.find((n) => n._id === id) || null;
  },

  async createNotice(input: {
    title: string;
    description: string;
    createdBy: string;
  }): Promise<NoticeRecord> {
    if (isMongoConnected()) {
      const created = await Notice.create(input);
      return serializeMongoDoc<NoticeRecord>(created);
    }
    const db = readLocalDb();
    const now = new Date().toISOString();
    const item: NoticeRecord = {
      _id: generateId(),
      title: input.title,
      description: input.description,
      createdBy: input.createdBy,
      createdAt: now,
      updatedAt: now,
    };
    db.notices.unshift(item);
    writeLocalDb(db);
    return item;
  },

  async updateNotice(
    id: string,
    updates: { title?: string; description?: string }
  ): Promise<NoticeRecord> {
    if (!isValidObjectId(id)) {
      throw new AppError('Notice not found', 404);
    }
    if (isMongoConnected()) {
      const notice = await Notice.findById(id);
      if (!notice) throw new AppError('Notice not found', 404);
      if (updates.title !== undefined) notice.title = updates.title;
      if (updates.description !== undefined) notice.description = updates.description;
      await notice.save();
      return serializeMongoDoc<NoticeRecord>(notice);
    }
    const db = readLocalDb();
    const idx = db.notices.findIndex((n) => n._id === id);
    if (idx === -1) throw new AppError('Notice not found', 404);
    if (updates.title !== undefined) db.notices[idx].title = updates.title;
    if (updates.description !== undefined) db.notices[idx].description = updates.description;
    db.notices[idx].updatedAt = new Date().toISOString();
    writeLocalDb(db);
    return db.notices[idx];
  },

  async deleteNotice(id: string): Promise<void> {
    if (!isValidObjectId(id)) {
      throw new AppError('Notice not found', 404);
    }
    if (isMongoConnected()) {
      const res = await Notice.findByIdAndDelete(id);
      if (!res) throw new AppError('Notice not found', 404);
      return;
    }
    const db = readLocalDb();
    const idx = db.notices.findIndex((n) => n._id === id);
    if (idx === -1) throw new AppError('Notice not found', 404);
    db.notices.splice(idx, 1);
    writeLocalDb(db);
  },

  // ================= PG PHOTOS GALLERY =================
  async listPhotos(): Promise<PhotoRecord[]> {
    const db = readLocalDb();
    return [...db.photos].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async addPhoto(input: {
    title: string;
    category: PhotoCategory;
    caption: string;
    imageUrl: string;
    uploadedBy: string;
  }): Promise<PhotoRecord> {
    const db = readLocalDb();
    const item: PhotoRecord = {
      _id: generateId(),
      title: input.title,
      category: input.category,
      caption: input.caption,
      imageUrl: input.imageUrl,
      isSample: false,
      uploadedBy: input.uploadedBy,
      createdAt: new Date().toISOString(),
    };
    db.photos.unshift(item);
    writeLocalDb(db);
    return item;
  },

  async updatePhoto(
    id: string,
    updates: {
      title?: string;
      category?: PhotoCategory;
      caption?: string;
      imageUrl?: string;
    }
  ): Promise<PhotoRecord> {
    const db = readLocalDb();
    const idx = db.photos.findIndex((p) => p._id === id);
    if (idx === -1) throw new AppError('Photo not found', 404);
    if (updates.title !== undefined) db.photos[idx].title = updates.title;
    if (updates.category !== undefined) db.photos[idx].category = updates.category;
    if (updates.caption !== undefined) db.photos[idx].caption = updates.caption;
    if (updates.imageUrl !== undefined) {
      db.photos[idx].imageUrl = updates.imageUrl;
      db.photos[idx].isSample = false;
    }
    writeLocalDb(db);
    return db.photos[idx];
  },

  async deletePhoto(id: string): Promise<void> {
    const db = readLocalDb();
    const idx = db.photos.findIndex((p) => p._id === id);
    if (idx === -1) throw new AppError('Photo not found', 404);
    db.photos.splice(idx, 1);
    writeLocalDb(db);
  },

  // ================= WEEKLY MESS MENU =================
  async getMenu(): Promise<MenuDayRecord[]> {
    const db = readLocalDb();
    return db.menu;
  },

  async updateMenu(menu: MenuDayRecord[]): Promise<MenuDayRecord[]> {
    const db = readLocalDb();
    db.menu = menu;
    writeLocalDb(db);
    return db.menu;
  },

  // ================= FOLLOW-UP PAYMENTS =================
  async getPaymentSettings(): Promise<PaymentSettingsRecord> {
    const db = readLocalDb();
    return db.paymentSettings;
  },

  async updatePaymentSettings(input: {
    payeeName: string;
    upiId: string;
    upiNumber: string;
    bankNote: string;
  }): Promise<PaymentSettingsRecord> {
    const db = readLocalDb();
    db.paymentSettings = {
      ...input,
      updatedAt: new Date().toISOString(),
    };
    writeLocalDb(db);
    return db.paymentSettings;
  },

  async listPayments(filter: { tenantId?: string } = {}): Promise<PaymentRecord[]> {
    const db = readLocalDb();
    const now = Date.now();
    return db.payments
      .filter((p) => (!filter.tenantId ? true : p.tenant === filter.tenantId))
      .map((p) => {
        if (p.status === 'Pending' && new Date(p.dueDate).getTime() < now) {
          return { ...p, status: 'Overdue' as const };
        }
        return p;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createPayment(input: {
    tenant: string;
    room: string | null;
    billingMonth: string;
    amount: number;
    dueDate: string;
    followUpNote?: string;
  }): Promise<PaymentRecord> {
    const db = readLocalDb();
    const now = new Date().toISOString();
    const isPastDue = new Date(input.dueDate).getTime() < Date.now();
    const item: PaymentRecord = {
      _id: generateId(),
      tenant: input.tenant,
      room: input.room,
      billingMonth: input.billingMonth,
      amount: input.amount,
      dueDate: input.dueDate,
      status: isPastDue ? 'Overdue' : 'Pending',
      followUpCount: 0,
      lastFollowUpAt: null,
      followUpNote: input.followUpNote || '',
      paymentMode: null,
      transactionRef: null,
      paidByTenant: false,
      paidAt: null,
      createdAt: now,
      updatedAt: now,
    };
    db.payments.unshift(item);
    writeLocalDb(db);
    return item;
  },

  async recordFollowUp(id: string, note: string): Promise<PaymentRecord> {
    const db = readLocalDb();
    const idx = db.payments.findIndex((p) => p._id === id);
    if (idx === -1) throw new AppError('Payment record not found', 404);
    if (db.payments[idx].status === 'Paid') {
      throw new AppError('This payment is already marked as Paid', 400);
    }
    const now = new Date().toISOString();
    db.payments[idx].status = 'Follow-up Sent';
    db.payments[idx].followUpCount += 1;
    db.payments[idx].lastFollowUpAt = now;
    db.payments[idx].followUpNote = note;
    db.payments[idx].updatedAt = now;
    writeLocalDb(db);
    return db.payments[idx];
  },

  async markPaymentPaid(
    id: string,
    paymentMode: PaymentMode,
    options: { transactionRef?: string; paidByTenant?: boolean } = {}
  ): Promise<PaymentRecord> {
    const db = readLocalDb();
    const idx = db.payments.findIndex((p) => p._id === id);
    if (idx === -1) throw new AppError('Payment record not found', 404);
    const now = new Date().toISOString();
    db.payments[idx].status = 'Paid';
    db.payments[idx].paymentMode = paymentMode;
    db.payments[idx].transactionRef = options.transactionRef || db.payments[idx].transactionRef || null;
    db.payments[idx].paidByTenant = options.paidByTenant ?? db.payments[idx].paidByTenant ?? false;
    db.payments[idx].paidAt = now;
    db.payments[idx].updatedAt = now;
    writeLocalDb(db);
    return db.payments[idx];
  },

  async findPaymentById(id: string): Promise<PaymentRecord | null> {
    const db = readLocalDb();
    return db.payments.find((p) => p._id === id) || null;
  },

  async deletePayment(id: string): Promise<void> {
    const db = readLocalDb();
    const idx = db.payments.findIndex((p) => p._id === id);
    if (idx === -1) throw new AppError('Payment record not found', 404);
    db.payments.splice(idx, 1);
    writeLocalDb(db);
  },

  // ================= PROPERTY LOCATION =================
  async getLocation(): Promise<PropertyLocationRecord> {
    const db = readLocalDb();
    return db.location;
  },

  async updateLocation(input: {
    propertyName: string;
    addressLine: string;
    city: string;
    lat: number;
    lng: number;
    landmarksNote: string;
  }): Promise<PropertyLocationRecord> {
    const db = readLocalDb();
    db.location = {
      ...input,
      updatedAt: new Date().toISOString(),
    };
    writeLocalDb(db);
    return db.location;
  },
};
