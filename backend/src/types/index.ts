export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export type SeatStatus = 'available' | 'locked' | 'booked';
export type SeatClass = 'economy' | 'business' | 'first';
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded';
export type FlightStatus = 'scheduled' | 'delayed' | 'cancelled' | 'completed';
