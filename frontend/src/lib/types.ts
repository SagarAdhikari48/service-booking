// TypeScript mirrors of the backend's Pydantic schemas.
// Keep these in sync with backend/app/schemas/*.py

export type UserRole = "CUSTOMER" | "ADMIN";

export type BookingStatus = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export const BOOKING_STATUSES: BookingStatus[] = [
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface Service {
  id: number;
  name: string;
  description: string;
  category: string;
  price: string; // Decimal arrives as a string, e.g. "2500.00"
  duration_minutes: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ServiceSummary {
  id: number;
  name: string;
  category: string;
  duration_minutes: number;
}

export interface UserSummary {
  id: number;
  email: string;
  full_name: string;
}

export interface Booking {
  id: number;
  scheduled_at: string;
  status: BookingStatus;
  contact_phone: string;
  address: string;
  notes: string;
  price_at_booking: string;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  service: ServiceSummary;
  customer: UserSummary;
  allowed_next_statuses: BookingStatus[];
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface AdminStats {
  total_users: number;
  total_services: number;
  active_services: number;
  total_bookings: number;
  bookings_by_status: Record<BookingStatus, number>;
}

// ---- Request bodies ----

export interface RegisterInput {
  email: string;
  full_name: string;
  password: string;
}

export interface ServiceInput {
  name: string;
  description: string;
  category: string;
  price: string;
  duration_minutes: number;
  is_active: boolean;
}

export interface BookingInput {
  service_id: number;
  scheduled_at: string; // ISO 8601 with timezone
  contact_phone: string;
  address: string;
  notes: string;
}

// ---- Error shape produced by the backend's exception handlers ----

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details: unknown;
  };
}