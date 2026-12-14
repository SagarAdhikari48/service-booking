import type { Booking, BookingStatus } from "./types";

/**  customers may cancel PENDING/CONFIRMED bookings that haven't started. */
export function canCustomerCancel(b: Booking): boolean {
  return (
    (b.status === "PENDING" || b.status === "CONFIRMED") &&
    new Date(b.scheduled_at) > new Date()
  );
}

/** Booking not finished/cancelled. */
export function isUpcoming(b: Booking): boolean {
  return (
    ["PENDING", "CONFIRMED", "IN_PROGRESS"].includes(b.status) &&
    new Date(b.scheduled_at) > new Date()
  );
}

/** Button text for moving a booking INTO each status (admin actions). */
export const STATUS_ACTION_LABELS: Record<BookingStatus, string> = {
  PENDING: "Reopen",
  CONFIRMED: "Confirm",
  IN_PROGRESS: "Start work",
  COMPLETED: "Mark completed",
  CANCELLED: "Cancel booking",
};
