// Typed HTTP client for the FastAPI backend.
// - attaches the access token to every request
// - on 401, refreshes the token once and retries the request
// - turns error responses into ApiError objects with the backend's code/message/details
import type {
  AdminStats,
  ApiErrorBody,
  Booking,
  BookingInput,
  BookingStatus,
  Page,
  RegisterInput,
  Service,
  ServiceInput,
  TokenResponse,
  User,
  UserRole,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

// ---------------------------------------------------------------- token storage

const ACCESS_KEY = "sb_access_token";
const REFRESH_KEY = "sb_refresh_token";
const isBrowser = typeof window !== "undefined";

export const tokenStore = {
  getAccess: () => (isBrowser ? localStorage.getItem(ACCESS_KEY) : null),
  getRefresh: () => (isBrowser ? localStorage.getItem(REFRESH_KEY) : null),
  set(access: string, refresh: string) {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

// ---------------------------------------------------------------- errors

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** For VALIDATION_ERROR responses: { fieldName: "message" } */
  get fieldErrors(): Record<string, string> {
    if (!Array.isArray(this.details)) return {};
    const result: Record<string, string> = {};
    for (const item of this.details as { field?: string; message?: string }[]) {
      if (item.field && item.message) result[item.field] = item.message;
    }
    return result;
  }
}

/** Human-readable message for any thrown value. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Something went wrong";
}

// ---------------------------------------------------------------- core request

type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue>;

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Query;
  auth?: boolean; // send the access token? (false for login/register)
}

function buildUrl(path: string, query?: Query): string {
  const url = new URL(API_URL + path);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

// Shared promise so that 5 requests failing at once trigger only ONE refresh call
let refreshPromise: Promise<boolean> | null = null;

function refreshTokens(): Promise<boolean> {
  const refreshToken = tokenStore.getRefresh();
  if (!refreshToken) return Promise.resolve(false);

  refreshPromise ??= (async () => {
    try {
      const res = await fetch(buildUrl("/auth/refresh"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as TokenResponse;
      tokenStore.set(data.access_token, data.refresh_token);
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export async function request<T>(path: string, options: RequestOptions = {}, isRetry = false): Promise<T> {
  const { method = "GET", body, query, auth = true } = options;

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = tokenStore.getAccess();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Cannot reach the server. Please check your connection.");
  }

  // Access token expired? Refresh once and retry the original request.
  if (res.status === 401 && auth && !isRetry && tokenStore.getRefresh()) {
    if (await refreshTokens()) return request<T>(path, options, true);
    tokenStore.clear();
    window.dispatchEvent(new Event("auth:logout")); // tell AuthContext the session is over
  }

  if (!res.ok) {
    let payload: ApiErrorBody | undefined;
    try {
      payload = (await res.json()) as ApiErrorBody;
    } catch {
      // response had no JSON body
    }
    throw new ApiError(
      res.status,
      payload?.error?.code ?? "HTTP_ERROR",
      payload?.error?.message ?? res.statusText,
      payload?.error?.details,
    );
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// ---------------------------------------------------------------- endpoints

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<TokenResponse>("/auth/login", { method: "POST", body: { email, password }, auth: false }),
    register: (data: RegisterInput) =>
      request<User>("/auth/register", { method: "POST", body: data, auth: false }),
    me: () => request<User>("/auth/me"),
  },

  services: {
    list: (query: Query = {}) => request<Page<Service>>("/services", { query }),
    categories: () => request<string[]>("/services/categories"),
    get: (id: number) => request<Service>(`/services/${id}`),
    create: (data: ServiceInput) => request<Service>("/services", { method: "POST", body: data }),
    update: (id: number, data: Partial<ServiceInput>) =>
      request<Service>(`/services/${id}`, { method: "PATCH", body: data }),
    remove: (id: number) => request<{ message: string }>(`/services/${id}`, { method: "DELETE" }),
  },

  bookings: {
    create: (data: BookingInput) => request<Booking>("/bookings", { method: "POST", body: data }),
    mine: (query: Query = {}) => request<Page<Booking>>("/bookings", { query }),
    get: (id: number) => request<Booking>(`/bookings/${id}`),
    cancel: (id: number) => request<Booking>(`/bookings/${id}/cancel`, { method: "POST" }),
  },

  admin: {
    stats: () => request<AdminStats>("/admin/stats"),
    bookings: (query: Query = {}) => request<Page<Booking>>("/admin/bookings", { query }),
    booking: (id: number) => request<Booking>(`/admin/bookings/${id}`),
    updateStatus: (id: number, status: BookingStatus) =>
      request<Booking>(`/admin/bookings/${id}/status`, { method: "PATCH", body: { status } }),
  },

  users: {
    list: (query: Query = {}) => request<Page<User>>("/users", { query }),
  },
};

/** Where each role lands after logging in. */
export function homeFor(role: UserRole): string {
  return role === "ADMIN" ? "/admin" : "/dashboard";
}