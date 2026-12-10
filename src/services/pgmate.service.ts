import api from './api';
import type {
  ComplaintItem,
  ComplaintPriority,
  ComplaintStatus,
  MenuDay,
  NoticeItem,
  OwnerDashboardData,
  PaymentItem,
  PaymentMode,
  PaymentSettings,
  PhotoCategory,
  PhotoItem,
  PropertyLocation,
  Room,
  RoomStatus,
  RoomType,
  TenantDashboardData,
  TenantItem,
  User,
  UserRole,
} from '../types';

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const authService = {
  async register(payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
    role: UserRole;
  }): Promise<{ user: User; token: string }> {
    const { data } = await api.post<ApiEnvelope<{ user: User; token: string }>>(
      '/auth/register',
      payload
    );
    return data.data;
  },

  async login(payload: {
    email: string;
    password: string;
  }): Promise<{ user: User; token: string }> {
    const { data } = await api.post<ApiEnvelope<{ user: User; token: string }>>(
      '/auth/login',
      payload
    );
    return data.data;
  },

  async getMe(): Promise<User> {
    const { data } = await api.get<ApiEnvelope<User>>('/auth/me');
    return data.data;
  },

  async updateProfile(payload: { name: string; phone: string }): Promise<User> {
    const { data } = await api.put<ApiEnvelope<User>>('/auth/profile', payload);
    return data.data;
  },
};

export const roomService = {
  async getAvailable(): Promise<Room[]> {
    const { data } = await api.get<ApiEnvelope<Room[]>>('/rooms/available');
    return data.data;
  },

  async getAll(params?: { status?: string; search?: string }): Promise<Room[]> {
    const { data } = await api.get<ApiEnvelope<Room[]>>('/rooms', { params });
    return data.data;
  },

  async getById(id: string): Promise<{ room: Room; occupants: TenantItem[] }> {
    const { data } = await api.get<ApiEnvelope<{ room: Room; occupants: TenantItem[] }>>(
      `/rooms/${id}`
    );
    return data.data;
  },

  async create(payload: {
    roomNumber: string;
    floor: number;
    roomType: RoomType;
    rent: number;
    capacity: number;
    status?: 'Available' | 'Maintenance';
  }): Promise<Room> {
    const { data } = await api.post<ApiEnvelope<Room>>('/rooms', payload);
    return data.data;
  },

  async update(
    id: string,
    payload: Partial<{
      roomNumber: string;
      floor: number;
      roomType: RoomType;
      rent: number;
      capacity: number;
      status: RoomStatus;
    }>
  ): Promise<Room> {
    const { data } = await api.put<ApiEnvelope<Room>>(`/rooms/${id}`, payload);
    return data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/rooms/${id}`);
  },

  async seedSample(): Promise<Room[]> {
    const { data } = await api.post<ApiEnvelope<Room[]>>('/rooms/seed-sample');
    return data.data;
  },
};

export const tenantService = {
  async getAll(params?: { status?: string; search?: string }): Promise<TenantItem[]> {
    const { data } = await api.get<ApiEnvelope<TenantItem[]>>('/tenants', { params });
    return data.data;
  },

  async allocate(
    tenantId: string,
    payload: { roomId: string; checkInDate?: string }
  ): Promise<TenantItem> {
    const { data } = await api.put<ApiEnvelope<TenantItem>>(
      `/tenants/${tenantId}/allocate`,
      payload
    );
    return data.data;
  },

  async vacate(tenantId: string): Promise<TenantItem> {
    const { data } = await api.put<ApiEnvelope<TenantItem>>(`/tenants/${tenantId}/vacate`);
    return data.data;
  },

  async applyRoom(payload: {
    roomId?: string;
    preferredRoomType?: RoomType;
    note?: string;
  }): Promise<User> {
    const { data } = await api.post<ApiEnvelope<User>>('/tenants/apply', payload);
    return data.data;
  },

  async requestVacate(payload: { vacateDate: string; reason: string }): Promise<User> {
    const { data } = await api.post<ApiEnvelope<User>>('/tenants/vacate-request', payload);
    return data.data;
  },

  async cancelVacateRequest(): Promise<User> {
    const { data } = await api.delete<ApiEnvelope<User>>('/tenants/vacate-request');
    return data.data;
  },
};

export const complaintService = {
  async getAll(params?: { status?: string; priority?: string }): Promise<ComplaintItem[]> {
    const { data } = await api.get<ApiEnvelope<ComplaintItem[]>>('/complaints', { params });
    return data.data;
  },

  async create(payload: {
    title: string;
    description: string;
    priority: ComplaintPriority;
  }): Promise<ComplaintItem> {
    const { data } = await api.post<ApiEnvelope<ComplaintItem>>('/complaints', payload);
    return data.data;
  },

  async updateStatus(id: string, status: ComplaintStatus): Promise<ComplaintItem> {
    const { data } = await api.patch<ApiEnvelope<ComplaintItem>>(`/complaints/${id}/status`, {
      status,
    });
    return data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/complaints/${id}`);
  },
};

export const noticeService = {
  async getAll(): Promise<NoticeItem[]> {
    const { data } = await api.get<ApiEnvelope<NoticeItem[]>>('/notices');
    return data.data;
  },

  async create(payload: { title: string; description: string }): Promise<NoticeItem> {
    const { data } = await api.post<ApiEnvelope<NoticeItem>>('/notices', payload);
    return data.data;
  },

  async update(id: string, payload: { title: string; description: string }): Promise<NoticeItem> {
    const { data } = await api.put<ApiEnvelope<NoticeItem>>(`/notices/${id}`, payload);
    return data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/notices/${id}`);
  },
};

export const photoService = {
  async getAll(): Promise<PhotoItem[]> {
    const { data } = await api.get<ApiEnvelope<PhotoItem[]>>('/photos');
    return data.data;
  },

  async add(payload: {
    title: string;
    category: PhotoCategory;
    caption: string;
    imageUrl: string;
  }): Promise<PhotoItem> {
    const { data } = await api.post<ApiEnvelope<PhotoItem>>('/photos', payload);
    return data.data;
  },

  async update(
    id: string,
    payload: Partial<{
      title: string;
      category: PhotoCategory;
      caption: string;
      imageUrl: string;
    }>
  ): Promise<PhotoItem> {
    const { data } = await api.put<ApiEnvelope<PhotoItem>>(`/photos/${id}`, payload);
    return data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/photos/${id}`);
  },
};

export const menuService = {
  async getAll(): Promise<MenuDay[]> {
    const { data } = await api.get<ApiEnvelope<MenuDay[]>>('/menu');
    return data.data;
  },

  async update(menu: MenuDay[]): Promise<MenuDay[]> {
    const { data } = await api.put<ApiEnvelope<MenuDay[]>>('/menu', { menu });
    return data.data;
  },
};

export const paymentService = {
  async getSettings(): Promise<PaymentSettings> {
    const { data } = await api.get<ApiEnvelope<PaymentSettings>>('/payments/settings');
    return data.data;
  },

  async updateSettings(payload: Omit<PaymentSettings, 'updatedAt'>): Promise<PaymentSettings> {
    const { data } = await api.put<ApiEnvelope<PaymentSettings>>('/payments/settings', payload);
    return data.data;
  },

  async getAll(params?: { status?: string }): Promise<PaymentItem[]> {
    const { data } = await api.get<ApiEnvelope<PaymentItem[]>>('/payments', { params });
    return data.data;
  },

  async create(payload: {
    tenantId: string;
    billingMonth: string;
    amount: number;
    dueDate: string;
    followUpNote?: string;
  }): Promise<PaymentItem> {
    const { data } = await api.post<ApiEnvelope<PaymentItem>>('/payments', payload);
    return data.data;
  },

  async tenantPay(
    id: string,
    payload: { paymentMode: 'UPI' | 'Bank Transfer' | 'Card'; transactionRef?: string }
  ): Promise<PaymentItem> {
    const { data } = await api.post<ApiEnvelope<PaymentItem>>(
      `/payments/${id}/tenant-pay`,
      payload
    );
    return data.data;
  },

  async sendFollowUp(id: string, note: string): Promise<PaymentItem> {
    const { data } = await api.patch<ApiEnvelope<PaymentItem>>(`/payments/${id}/followup`, {
      note,
    });
    return data.data;
  },

  async markPaid(
    id: string,
    paymentMode: PaymentMode,
    transactionRef?: string
  ): Promise<PaymentItem> {
    const { data } = await api.patch<ApiEnvelope<PaymentItem>>(`/payments/${id}/pay`, {
      paymentMode,
      transactionRef,
    });
    return data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/payments/${id}`);
  },
};

export const locationService = {
  async get(): Promise<PropertyLocation> {
    const { data } = await api.get<ApiEnvelope<PropertyLocation>>('/location');
    return data.data;
  },

  async update(payload: Omit<PropertyLocation, 'updatedAt'>): Promise<PropertyLocation> {
    const { data } = await api.put<ApiEnvelope<PropertyLocation>>('/location', payload);
    return data.data;
  },
};

export const dashboardService = {
  async getOwner(): Promise<OwnerDashboardData> {
    const { data } = await api.get<ApiEnvelope<OwnerDashboardData>>('/dashboard/owner');
    return data.data;
  },

  async getTenant(): Promise<TenantDashboardData> {
    const { data } = await api.get<ApiEnvelope<TenantDashboardData>>('/dashboard/tenant');
    return data.data;
  },
};
