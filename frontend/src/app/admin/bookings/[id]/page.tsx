"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageSpinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useAsync } from "@/hooks/useAsync";
import { api, errorMessage } from "@/lib/api";
import { STATUS_ACTION_LABELS } from "@/lib/bookings";
import { formatDateTime, formatDuration, formatPrice, formatStatus } from "@/lib/format";
import type { BookingStatus } from "@/lib/types";

export default function AdminBookingDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const bookingId = Number(id);
  const { data: booking, loading, error, setData } = useAsync(
    () => (Number.isInteger(bookingId) && bookingId > 0 ? api.admin.booking(bookingId) : Promise.reject(new Error("Booking not found"))),
    [bookingId],
  );
  const [pending, setPending] = useState<BookingStatus | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function changeStatus(status: BookingStatus) {
    if (!window.confirm(`${STATUS_ACTION_LABELS[status]} — booking #${bookingId}?`)) return;
    setPending(status);
    setMessage(null);
    try {
      const updated = await api.admin.updateStatus(bookingId, status);
      setData(updated); // the API returns the updated booking: no need to refetch
      setMessage({ type: "success", text: `Status changed to ${formatStatus(updated.status)}.` });
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    } finally {
      setPending(null);
    }
  }

  if (loading && !booking) return <PageSpinner />;
  if (error || !booking) {
    return (
      <div className="space-y-4">
        <Alert>{error ?? "Booking not found"}</Alert>
        <Link href="/admin/bookings" className="text-sm font-medium text-brand-600 hover:underline">
          ← Back to bookings
        </Link>
      </div>
    );
  }

  const b = booking;
  const rows: [string, string][] = [
    ["Service", `${b.service.name} (${b.service.category})`],
    ["Appointment", `${formatDateTime(b.scheduled_at)} · ${formatDuration(b.service.duration_minutes)}`],
    ["Price agreed", formatPrice(b.price_at_booking)],
    ["Customer", `${b.customer.full_name} <${b.customer.email}>`],
    ["Phone", b.contact_phone],
    ["Address", b.address || "—"],
    ["Notes", b.notes || "—"],
    ["Booked at", formatDateTime(b.created_at)],
    ["Last updated", formatDateTime(b.updated_at)],
  ];
  if (b.cancelled_at) rows.push(["Cancelled at", formatDateTime(b.cancelled_at)]);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/admin/bookings" className="text-sm font-medium text-brand-600 hover:underline">
        ← All bookings
      </Link>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Booking #{b.id}</h1>
          <StatusBadge status={b.status} />
        </div>

        <dl className="mt-6 divide-y divide-slate-100">
          {rows.map(([label, value]) => (
            <div key={label} className="grid gap-1 py-3 sm:grid-cols-3">
              <dt className="text-sm text-slate-500">{label}</dt>
              <dd className="whitespace-pre-line text-sm sm:col-span-2">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card className="space-y-3 p-6">
        <h2 className="font-semibold">Update status</h2>
        {message && <Alert type={message.type}>{message.text}</Alert>}
        {b.allowed_next_statuses.length === 0 ? (
          <p className="text-sm text-slate-500">
            This booking is {formatStatus(b.status).toLowerCase()}. It can&apos;t be changed any more.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {b.allowed_next_statuses.map((s) => (
              <Button
                key={s}
                variant={s === "CANCELLED" ? "danger" : "primary"}
                loading={pending === s}
                disabled={pending !== null}
                onClick={() => changeStatus(s)}
              >
                {STATUS_ACTION_LABELS[s]}
              </Button>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}