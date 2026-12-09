import type { Booking } from "./types";

/**  customers may cancel PENDING/CONFIRMED bookings that haven't started. */
export function canCustomerCancel(b: Booking): boolean {
  return (b.status === "PENDING" || b.status === "CONFIRMED") && new Date(b.scheduled_at) > new Date();
}

/** Booking not finished/cancelled. */
export function isUpcoming(b: Booking): boolean {
  return ["PENDING", "CONFIRMED", "IN_PROGRESS"].includes(b.status) && new Date(b.scheduled_at) > new Date();
}